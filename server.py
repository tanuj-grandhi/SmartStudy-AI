#!/usr/bin/env python3
"""SmartStudy AI — Dev server with no-cache headers so browser always gets fresh files."""
import http.server, socketserver, os

PORT = 3000

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, format, *args):
        print(f"  {args[0]} {args[1]}")

os.chdir(os.path.dirname(os.path.abspath(__file__)))
print(f"\n[SmartStudy AI] Running at http://localhost:{PORT}")
print(f"   No-cache mode: ON (files always fresh)\n")
with socketserver.TCPServer(("", PORT), NoCacheHandler) as httpd:
    httpd.serve_forever()
