FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache wget
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 4001
CMD ["node", "src/server.js"]
