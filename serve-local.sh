#!/bin/sh
cd "$(dirname "$0")/static" || exit 1
echo "Serving Locality embed shell: $(pwd)"
echo "Open: http://127.0.0.1:8773/"
exec python3 -m http.server 8773 --bind 127.0.0.1
