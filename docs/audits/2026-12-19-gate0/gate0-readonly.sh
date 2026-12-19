#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C GIT_OPTIONAL_LOCKS=0
repo=${1:?repository}; main=${2:?pinned main}; output=${3:?output folder}
mkdir -p "$output"
g(){ git -C "$repo" "$@"; }
branches=(e664e7e 4191d95 a3b2030 c791c80 6c0115f d7d2a12 ccedb4b bfe619a 4f11028)
selected=(e664e7e a3b2030 6c0115f d7d2a12 ccedb4b bfe619a)
declare -A sha
{
printf 'UTC: %s\n' "$(date -u +%FT%TZ)"
g --version
printf 'pinned main=%s\n' "$(g rev-parse "${main}^{commit}")"
printf '\n# For each: pinned tip, git merge-base --all main tip, git rev-list --count main..tip\n'
for b in "${branches[@]}"; do
 sha[$b]=$(g rev-parse "${b}^{commit}")
 printf '\n%s %s\n' "$b" "${sha[$b]}"
 g merge-base --all "$main" "${sha[$b]}"
 g rev-list --count "$main..${sha[$b]}"
done
printf '\n# git merge-base --is-ancestor A B (0 yes; 1 no); diagonal included\n'
printf 'A\\B'
printf '\t%s' "${branches[@]:0:8}"
printf '\n'
for a in "${branches[@]:0:8}"; do
 printf '%s' "$a"
 for b in "${branches[@]:0:8}"; do
   rc=0; g merge-base --is-ancestor "${sha[$a]}" "${sha[$b]}" || rc=$?
   if ((rc>1)); then exit "$rc"; fi
   printf '\t%s' "$rc"
 done
 printf '\n'
done
printf '\n# git merge-base --octopus --all of the six selected tips (no artificial merge)\n'
bases=$(g merge-base --octopus --all "${selected[@]}")
printf '%s\n' "$bases"
printf '\n# Common ancestor validation and actual git diff --stat\n'
for base in $bases; do
 for b in "${selected[@]}"; do 
    g merge-base --is-ancestor "$base" "${sha[$b]}"
    printf '\n$ git diff --stat %s..%s\n' "$base" "${sha[$b]}"
    g diff --stat "$base..${sha[$b]}"
 done
done
printf '\n$ git diff --stat d7d2a12..ccedb4b\n'
g diff --stat "${sha[d7d2a12]}..${sha[ccedb4b]}"
} > "$output/gate0-git.raw.txt" 2> "$output/gate0-git.stderr"
{
printf '# Compare geometry/runtime paths: against each branch merge-base, and each commit parent\n'
for b in d7d2a12 ccedb4b; do
 tip=${sha[$b]}
 for base in $(g merge-base --all "$main" "$tip") $(g rev-parse "${tip}^1"); do
  printf '\n%s..%s\n' "$base" "$tip"
  for ref in "$base" "$tip"; do
   printf '\n%s tree\n' "$ref"
   g ls-tree -r "$ref" | grep -E '/(excavation|galleries|m02-world-ride)\.ts$' || true
  done
  g diff --no-ext-diff --find-renames --full-index "$base..$tip" -- ':(glob)**/excavation.ts' ':(glob)**/galleries.ts' ':(glob)**/m02-world-ride.ts'
 done
done
printf '\n# Same files d7d2a12..ccedb4b\n'
g diff --no-ext-diff --find-renames --full-index d7d2a12..ccedb4b -- ':(glob)**/excavation.ts' ':(glob)**/galleries.ts' ':(glob)**/m02-world-ride.ts'
printf '\n# M03 lookout files and referencing source/build scripts (full tree search)\n'
g ls-tree -r "${sha[6c0115f]}" | grep -E 'river-lookout' || true
g grep -n -i -E 'river.lookout' "${sha[6c0115f]}" -- '*.ts' '*.mjs' '*.js' '*.json' '*.html' || test "$?" = 1
} > "$output/gate0-geometry.raw.txt" 2> "$output/gate0-geometry.stderr"
