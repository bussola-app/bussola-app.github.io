"""Servidor dos testes no GitHub Actions: serve o app e grava o resultado que a página /testes/?ci=1 envia."""
import http.server, functools, os, sys

RAIZ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
SAIDA = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else "resultado.json")

class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/resultado.json":
            self.send_response(404); self.end_headers(); return
        n = min(int(self.headers.get("Content-Length", 0)), 1_000_000)
        with open(SAIDA, "wb") as f:
            f.write(self.rfile.read(n))
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")
    def log_message(self, *a):
        pass

http.server.ThreadingHTTPServer(("127.0.0.1", 8000), functools.partial(H, directory=RAIZ)).serve_forever()
