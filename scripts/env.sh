# リポジトリルートで source scripts/env.sh を実行
if [ -x "$PWD/.local/node/bin/node" ]; then
  export PATH="$PWD/.local/node/bin:$PATH"
fi
if [ -x "$PWD/.local/usr/lib/jvm/java-21-openjdk-amd64/bin/java" ]; then
  export JAVA_HOME="$PWD/.local/usr/lib/jvm/java-21-openjdk-amd64"
  export PATH="$JAVA_HOME/bin:$PATH"
fi
