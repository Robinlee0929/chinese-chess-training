#!/usr/bin/env bash
set -eu
source_dir="$1"; destination="$2"; qa_dir="$3"
if [ -n "${QA_GEM_HOME:-}" ]; then export GEM_HOME="$QA_GEM_HOME"; export GEM_PATH="$QA_GEM_HOME"; fi
export BUNDLE_GEMFILE="$qa_dir/Gemfile" JEKYLL_ENV=production PAGES_ENV=dotcom PAGES_REPO_NWO=Robinlee0929/chinese-chess-training
ruby -rbundler/setup -rgithub-pages -e 'load Gem.bin_path("jekyll", "jekyll")' -- build --safe --config "$source_dir/_config.yml,$qa_dir/pages-context.yml" --source "$source_dir" --destination "$destination"
