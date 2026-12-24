#!/usr/bin/env python3
"""Convert a trained network checkpoint JSON (from selfplay.py) into weights/<key>.json + weights/<key>.bin.

Usage:
  python3 tools/to_browser.py <checkpoint.json> <key> "<Display Name>" <map> [--fp32] [--c1] [--add]

Examples:
  python3 tools/to_browser.py runs/sw12/latest.json sw-caps2 "Caps Simple World 12" sw --c1 --add
  python3 tools/to_browser.py runs/sm10/latest.json sm-dom2 "World Dom Supermax 10" sm --add

Zero external dependencies (uses Python stdlib struct for IEEE-754 Float16/Float32).
"""
import argparse
import json
import os
import struct


def flatten(obj, out):
    if isinstance(obj, list):
        for x in obj:
            flatten(x, out)
    else:
        out.append(float(obj))


def main():
    ap = argparse.ArgumentParser(description='Export a checkpoint JSON to weights/<key>.json + .bin')
    ap.add_argument('src', help='Input checkpoint JSON (with top-level "weights" dict)')
    ap.add_argument('key', help='Short key/filename stem (e.g. sw-caps2)')
    ap.add_argument('name', help='Display name shown in bot dropdown (e.g. "Caps Simple World 12")')
    ap.add_argument('map', help='Map id (e.g. sw, sm, br, ca, mi, mr)')
    ap.add_argument('--fp32', action='store_true', help='Store Float32 instead of default Float16')
    ap.add_argument('--c1', action='store_true', help='Mark as Capital Conquest (c1) bot in bots.json')
    ap.add_argument('--note', default='', help='Optional long description for bots.json')
    ap.add_argument('--add', action='store_true', help='Automatically prepend/update entry in bots.json')
    args = ap.parse_args()

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    wdir = os.path.join(root, 'weights')
    os.makedirs(wdir, exist_ok=True)

    w = json.load(open(args.src, 'r', encoding='utf-8'))['weights']
    order = list(w)
    vals = []
    for k in order:
        flatten(w[k]['data'], vals)

    dtype = 'f32' if args.fp32 else 'f16'
    fmt = f'<{len(vals)}f' if args.fp32 else f'<{len(vals)}e'
    raw = struct.pack(fmt, *vals)

    hdr = {
        'format': 'a4',
        'dtype': dtype,
        'map': args.map,
        'note': args.note or args.name,
        'order': order,
        'shapes': {k: w[k]['shape'] for k in order},
    }

    hdr_path = os.path.join(wdir, f'{args.key}.json')
    bin_path = os.path.join(wdir, f'{args.key}.bin')
    open(hdr_path, 'w', encoding='utf-8').write(json.dumps(hdr, separators=(',', ':')))
    open(bin_path, 'wb').write(raw)
    print(f'Wrote weights/{args.key}.json + weights/{args.key}.bin ({len(raw)/1024/1024:.2f} MB, {dtype}, {len(order)} tensors)')

    entry = {
        'key': args.key,
        'name': args.name,
        'map': args.map,
        'hdr': f'weights/{args.key}.json',
        'bin': f'weights/{args.key}.bin',
        'ver': args.note or args.name,
    }
    if args.c1:
        entry.update({'c1': True, 'openMix': [1, 2, 0, 0], 'placeTop': True, 'finish': True, 'slow': True})

    if args.add:
        bpath = os.path.join(root, 'bots.json')
        doc = json.load(open(bpath, 'r', encoding='utf-8'))
        doc['models'] = [entry] + [m for m in doc.get('models', []) if m.get('key') != args.key]
        open(bpath, 'w', encoding='utf-8').write(json.dumps(doc, indent=2) + '\n')
        print(f'Updated bots.json with "{args.name}" ({args.key})')
    else:
        print('\nAdd to bots.json -> "models":')
        print(json.dumps(entry, indent=2))


if __name__ == '__main__':
    main()
