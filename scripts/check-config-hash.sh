#!/bin/bash
# Script simples de detecção de mudança em arquivos de configuração
# Uso: ./check-config-hash.sh /caminho/para/arquivo.conf

HASH_FILE="/tmp/netwatch-config-hashes.txt"
TARGET="$1"

if [ -z "$TARGET" ]; then
  echo "Uso: $0 <arquivo>"
  exit 1
fi

if [ ! -f "$TARGET" ]; then
  echo "Arquivo não encontrado: $TARGET"
  exit 1
fi

CURRENT=$(sha256sum "$TARGET" | awk '{print $1}')
KEY=$(basename "$TARGET")

if grep -q "^$KEY " "$HASH_FILE" 2>/dev/null; then
  OLD=$(grep "^$KEY " "$HASH_FILE" | awk '{print $2}')
  if [ "$CURRENT" != "$OLD" ]; then
    echo "ALERTA: $TARGET foi modificado!"
    echo "$KEY $CURRENT" > "$HASH_FILE.tmp"
    grep -v "^$KEY " "$HASH_FILE" >> "$HASH_FILE.tmp" 2>/dev/null
    mv "$HASH_FILE.tmp" "$HASH_FILE"
    exit 2
  else
    echo "OK: $TARGET sem alterações"
  fi
else
  echo "$KEY $CURRENT" >> "$HASH_FILE"
  echo "Hash inicial registrado para $TARGET"
fi
