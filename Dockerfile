FROM node:20-alpine

WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY data ./data
COPY private ./private
COPY public ./public

RUN mkdir -p /app/persistent
ENV NODE_ENV=production
ENV PORT=3456
ENV DATA_DIR=/app/persistent

EXPOSE 3456

CMD ["node", "server.js"]
