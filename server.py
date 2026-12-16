#!/usr/bin/env python3
"""Lightweight local dev server for Risk AI Sandbox.
- Threaded HTTP so parallel fetches never queue behind each other
- Gzip compression for HTML/CSS/JS/JSON/SVG
- Long cache for immutable weight .bin files; no-cache for code/UI/config so edits show on refresh
"""
import gzip
import mimetypes
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

COMPRESS_EXTS = {'.html', '.css', '.js', '.json', '.svg', '.txt'}


class SeerHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.split('?', 1)[0]
        if path.startswith('/weights/') and path.endswith('.bin'):
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        else:
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        accept_gz = 'gzip' in (self.headers.get('Accept-Encoding') or '')
        fs_path = self.translate_path(self.path)
        ext = os.path.splitext(fs_path)[1].lower()
        if accept_gz and os.path.isfile(fs_path) and ext in COMPRESS_EXTS:
            try:
                raw = open(fs_path, 'rb').read()
                gz = gzip.compress(raw, compresslevel=6)
                ctype = mimetypes.guess_type(fs_path)[0] or 'application/octet-stream'
                if ctype.startswith('text/') or ctype in ('application/javascript', 'application/json'):
                    ctype += '; charset=utf-8'
                self.send_response(200)
                self.send_header('Content-Type', ctype)
                self.send_header('Content-Encoding', 'gzip')
                self.send_header('Vary', 'Accept-Encoding')
                self.send_header('Content-Length', str(len(gz)))
                self.end_headers()
                self.wfile.write(gz)
                return
            except OSError:
                pass
        super().do_GET()

    def log_message(self, fmt, *args):
        sys.stderr.write(f"{self.address_string()} - {fmt % args}\n")
        sys.stderr.flush()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    srv = ThreadingHTTPServer(('0.0.0.0', port), SeerHandler)
    print(f"Serving Risk AI Sandbox on http://localhost:{port}/index.html", flush=True)
    srv.serve_forever()
