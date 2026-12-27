FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.js ./
# Serve original TORI resources from this image.
COPY java-server/res ./res
ENV TORI_RES_DIR=/app/res
EXPOSE 8080
CMD ["node", "server.js"]
