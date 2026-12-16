FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data && chown node:node /data && touch /data/.keep && chown node:node /data/.keep
COPY server.mjs test.mjs ./
COPY public ./public
USER node
RUN node test.mjs
EXPOSE 8080
CMD ["node","server.mjs"]
