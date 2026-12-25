FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
# Run as the unprivileged "node" user, never as root
USER node
EXPOSE 4000
# Create/upgrade the tables, then start the API
CMD ["sh", "-c", "node src/db/migrate.js && node src/server.js"]
