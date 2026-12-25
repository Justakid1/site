FROM node:22-alpine

WORKDIR /app
COPY package.json server.js s3-store.js ./
COPY public ./public

RUN mkdir -p /app/data/files /app/data/icons

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

EXPOSE 3000
CMD ["node", "server.js"]
