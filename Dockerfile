FROM node:20-alpine

ENV NODE_ENV=production \
    PORT=8080 \
    GAME_HOST=127.0.0.1 \
    GAME_PORT=14445 \
    TORI_RES_DIR=/app/res

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund \
    && npm cache clean --force

COPY server.js ./

RUN mkdir -p /app/res \
    && chown -R node:node /app

USER node

VOLUME ["/app/res"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
