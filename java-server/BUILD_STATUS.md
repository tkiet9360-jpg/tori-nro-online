# Build output

The CI workflow compiles the recovered Java 8 source and publishes the runnable shaded JAR as an Actions artifact named `tori-original-server`.

The complete original TORI resource pack is now committed under `java-server/res/` on `tori-foundation`. The Java server Docker build copies this directory into the image at `./res`.

Build status is verified from GitHub Actions; this does not mean the runtime is configured. MySQL schemas and server environment settings are still required before starting the server.
