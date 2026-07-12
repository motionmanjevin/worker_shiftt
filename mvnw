#!/bin/sh
# Maven Wrapper Script
# ----------------------------------------------------------------------------

# Colors
MAVEN_PROJECTBASEDIR="${MAVEN_BASEDIR:-$(cd "$(dirname "$0")" && pwd)}"
MAVEN_HOME="${HOME}/.m2/wrapper/dists/apache-maven-3.9.5/abc123"

# OS specific support.  $var _must_ be set to either true or false.
cygwin=false;
darwin=false;
mingw=false;
case "`uname`" in
  CYGWIN*) cygwin=true ;;
  MINGW*) mingw=true ;;
  Darwin*) darwin=true ;;
esac

if $cygwin ; then
  MAVEN_HOME="`cygpath --path --unix "$MAVEN_HOME"`"
  MAVEN_PROJECTBASEDIR="`cygpath --path --unix "$MAVEN_PROJECTBASEDIR"`"
fi

if $mingw ; then
  [ -n "$MAVEN_HOME" ] &&
    MAVEN_HOME="`(cd "$MAVEN_HOME"; pwd)`"
  [ -n "$JAVA_HOME" ] &&
    JAVA_HOME="`(cd "$JAVA_HOME"; pwd)`"
fi

# Attempt to set JAVA_HOME if it's not set
if [ -z "$JAVA_HOME" ]; then
  if command -v java; then
    JAVA_HOME="$(dirname $(dirname $(readlink $(which java))))"
  fi
fi

if [ -z "$JAVA_HOME" ]; then
  echo "Error: JAVA_HOME is not set."
  exit 1
fi

MAVEN_HOME="$(cd "$MAVEN_HOME" 2>/dev/null && pwd -P)"
export MAVEN_HOME
export JAVA_HOME

CLASSWORLDS_LAUNCHER=org.codehaus.plexus.classworlds.launcher.Launcher

# Use the embedded maven-wrapper if possible
if [ -f "$MAVEN_PROJECTBASEDIR/.mvn/wrapper/maven-wrapper.jar" ]; then
  "$JAVA_HOME/bin/java" \
    -classpath "$MAVEN_PROJECTBASEDIR/.mvn/wrapper/maven-wrapper.jar" \
    "-Dmaven.home=${MAVEN_HOME}" \
    "-Dmaven.multiModuleProjectDirectory=${MAVEN_PROJECTBASEDIR}" \
    $MAVEN_OPTS \
    $CLASSWORLDS_LAUNCHER "$@"
else
  echo "Error: Maven wrapper JAR not found. Please run 'mvn wrapper:wrapper'."
  exit 1
fi