#!/usr/bin/env python3
"""Generate release API pages and validate every published manifest offline."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import sys
import yaml
from jsonschema import Draft7Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]


def records():
    for directory in sorted((ROOT / 'schemas').glob('v*')):
        provenance = json.loads((directory / 'provenance.json').read_text())
        expected = set(provenance['sha256'])
        actual = {p.name for p in directory.glob('*.json')} - {'provenance.json'}
        if actual != expected:
            raise ValueError(f'{directory.name}: schema inventory differs from provenance')
        for name, digest in sorted(provenance['sha256'].items()):
            raw = (directory / name).read_bytes()
            if hashlib.sha256(raw).hexdigest() != digest:
                raise ValueError(f'{directory.name}/{name}: schema digest mismatch')
            yield directory.name, provenance, json.loads(raw)


def fields(schema, path='', required=True):
    yield path, schema, required
    for name, child in sorted(schema.get('properties', {}).items()):
        yield from fields(child, f'{path}.{name}' if path else name, name in schema.get('required', []))
    if isinstance(schema.get('items'), dict):
        yield from fields(schema['items'], path + '[]', False)
    if isinstance(schema.get('additionalProperties'), dict):
        yield from fields(schema['additionalProperties'], path + '{}', False)


def examples(minor, kind):
    result = []
    for file in sorted((ROOT / 'public' / 'examples' / minor).glob('*.yaml')):
        for document in yaml.safe_load_all(file.read_text()):
            if isinstance(document, dict) and document.get('kind') == kind:
                result.append(file.name)
                break
    return result


def page(minor, provenance, record):
    kind = record['kind']
    lines = ['---', f'title: {json.dumps(kind)}', f'description: {json.dumps("Generated " + kind + " API contract for " + minor)}', '---', '',
             f'# {kind}', '', '> Generated. Do not edit by hand.', '',
             f'Product release: `{provenance["tag"]}`; commit: `{provenance["commit"]}`.', '',
             f'Kubernetes API: `{record["apiVersion"]}`. Scope: **{record["scope"]}**. Served: **{str(record["served"]).lower()}**. Storage version: **{str(record["storage"]).lower()}**.', '',
             'This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.', '',
             'Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.', '',
             '## YAML examples', '']
    matches = examples(minor, kind)
    lines.extend(f'- [{name}](/examples/{minor}/{name})' for name in matches)
    if not matches:
        raise ValueError(f'{minor}/{kind}: no complete public manifest example')
    if record.get('metadataAnnotations'):
        lines += ['', '## Metadata annotations', '', 'Annotation identifiers exported from the release API constants. Authorization and reconciliation semantics are controller-side policy, not structural schema validation.', '']
        lines.extend(f'- `{name}`: `{value}`' for name, value in sorted(record['metadataAnnotations'].items()))
    lines += ['', '## Fields', '', 'Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.', '']
    for path, schema, required in fields(record['schema']):
        lines += [f'### {path or "Resource"}', '', f'Type: `{schema.get("type", "unspecified")}`. Required: **{"yes" if required else "no"}**.', '', schema.get('description', 'No description supplied by the release schema.'), '']
        constraints = {key: value for key, value in schema.items() if key not in {'type', 'description', 'properties', 'items', 'additionalProperties'}}
        if 'additionalProperties' in schema and not isinstance(schema['additionalProperties'], dict):
            constraints['additionalProperties'] = schema['additionalProperties']
        if constraints:
            lines += ['Constraints and schema annotations:', '', '```json', json.dumps(constraints, indent=2, sort_keys=True), '```', '']
    return '\n'.join(lines) + '\n'


def generate(check):
    expected = {}
    for minor, provenance, record in records():
        path = ROOT / 'content' / minor / 'api' / (record['kind'].lower() + '.md')
        expected[path] = page(minor, provenance, record)
    stale = []
    for path, content in expected.items():
        if not path.exists() or path.read_text() != content:
            if check:
                stale.append(str(path.relative_to(ROOT)))
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content)
    for directory in (ROOT / 'content').glob('v*/api'):
        for path in directory.glob('*.md'):
            if path not in expected:
                raise ValueError(f'unexpected generated API page: {path.relative_to(ROOT)}')
    if stale:
        raise ValueError('generated API drift: ' + ', '.join(stale))


def structural(schema):
    schema = copy.deepcopy(schema)
    def visit(node):
        if not isinstance(node, dict):
            return
        if node.get('nullable'):
            node['type'] = [node['type'], 'null'] if 'type' in node else ['null', 'object']
        if node.get('x-kubernetes-int-or-string'):
            node.pop('type', None)
            node['anyOf'] = [{'type': 'integer'}, {'type': 'string'}]
        if node.get('type') == 'object' and not node.get('x-kubernetes-preserve-unknown-fields'):
            node.setdefault('additionalProperties', False)
        for child in node.get('properties', {}).values():
            visit(child)
        visit(node.get('items'))
        visit(node.get('additionalProperties'))
        for key in ('allOf', 'oneOf', 'anyOf'):
            for child in node.get(key, []):
                visit(child)
    visit(schema)
    # ObjectMeta is supplied by Kubernetes, not expanded in CRD structural schemas.
    schema['properties']['metadata'] = {'type': 'object', 'properties': {
        'name': {'type': 'string'}, 'generateName': {'type': 'string'}, 'namespace': {'type': 'string'},
        'labels': {'type': 'object', 'additionalProperties': {'type': 'string'}},
        'annotations': {'type': 'object', 'additionalProperties': {'type': 'string'}}}, 'additionalProperties': False}
    return schema


def validate():
    contracts = {(minor, r['apiVersion'], r['kind']): r for minor, _, r in records()}
    policy_path = ROOT / 'scripts' / 'reference' / 'non-autocode.json'
    policies = json.loads(policy_path.read_text()) if policy_path.exists() else {}
    used = set()
    count = 0
    for file in sorted((ROOT / 'public' / 'examples').glob('v*/*.yaml')):
        minor = file.parent.name
        for index, document in enumerate(yaml.safe_load_all(file.read_text()), 1):
            if document is None:
                continue
            identity = f'{file.relative_to(ROOT).as_posix()}#{index}'
            if not isinstance(document, dict):
                raise ValueError(f'{identity}: expected a complete mapping manifest')
            key = (minor, document.get('apiVersion'), document.get('kind'))
            if key not in contracts:
                if str(document.get('apiVersion', '')).startswith('autocode.k8s-autocode.dev/'):
                    raise ValueError(f'{identity}: unknown Autocode contract {key}')
                policy = policies.get(identity)
                if not policy or not policy.get('reason') or policy.get('apiVersion') != document.get('apiVersion') or policy.get('kind') != document.get('kind'):
                    raise ValueError(f'{identity}: non-Autocode document requires explicit apiVersion/kind/reason policy')
                if policy.get('schema'):
                    schema = json.loads((ROOT / policy['schema']).read_text())
                elif policy.get('mode') == 'external-prerequisite':
                    used.add(identity)
                    continue
                else:
                    raise ValueError(f'{identity}: policy requires local schema or external-prerequisite mode')
                used.add(identity)
            else:
                schema = structural(contracts[key]['schema'])
                schema['properties']['apiVersion'] = {'const': key[1]}
                schema['properties']['kind'] = {'const': key[2]}
                schema.setdefault('required', []).extend(['apiVersion', 'kind', 'metadata'])
            validator = Draft7Validator(schema, format_checker=FormatChecker())
            errors = sorted(validator.iter_errors(document), key=lambda error: str(list(error.path)))
            if errors:
                raise ValueError(identity + ': ' + '; '.join(f'{list(e.path)}: {e.message}' for e in errors))
            count += 1
    if set(policies) != used:
        raise ValueError('stale non-Autocode policies: ' + ', '.join(sorted(set(policies) - used)))
    if not count:
        raise ValueError('no Autocode examples validated')
    print(f'Validated {count} manifests; {len(used)} explicitly classified non-Autocode documents. CEL/admission/reconciliation not executed.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['generate', 'validate'])
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    try:
        generate(args.check) if args.command == 'generate' else validate()
    except (ValueError, KeyError) as error:
        print(error, file=sys.stderr)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
