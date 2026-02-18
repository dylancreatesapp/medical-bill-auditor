FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build app
RUN npm run build

# Create SQLite data directory
RUN mkdir -p /app/prisma

# Expose port
EXPOSE 3000

# Set database URL
ENV DATABASE_URL="file:./prisma/dev.db"
ENV NODE_ENV="production"

# Initialize database and start app
CMD npm run db:push && npm start
