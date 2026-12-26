#!/usr/bin/env bash
# Khronos glTF validator over every GLB.  Needs Node:  npx @gltf-transform/cli
# Usage:  bash tools/validate_glb.sh            (from models/)
set -u
cd "$(dirname "$0")/.."
GT="${GT:-npx --yes @gltf-transform/cli}"
bad=0
for f in glb/*.glb; do
  if $GT validate "$f" 2>&1 | grep -q "No errors found"; then
    printf "OK   %s\n" "$f"
  else
    printf "FAIL %s\n" "$f"; bad=$((bad+1))
  fi
done
echo "checked $(ls glb/*.glb | wc -l) files, failures=$bad"
exit $bad
