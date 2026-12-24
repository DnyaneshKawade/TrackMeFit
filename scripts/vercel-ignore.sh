#!/bin/bash
# Vercel "Ignored Build Step": exit 0 skips the build, exit 1 builds.
# Main always builds. Unfinished work ("[wip]" in the commit message) gets no
# preview build, so half-done pushes don't fail and send emails.
if [ "$VERCEL_GIT_COMMIT_REF" = "main" ]; then exit 1; fi
case "$VERCEL_GIT_COMMIT_MESSAGE" in
  *"[wip]"*) echo "Unfinished work: no preview build."; exit 0 ;;
esac
exit 1
