# Build output

The CI workflow compiles the recovered Java 8 source and publishes the runnable shaded JAR as an Actions artifact named `tori-original-server`.

Build status is verified from GitHub Actions; this does not mean the runtime is configured. MySQL schemas and original game resources are still required before starting the server.
