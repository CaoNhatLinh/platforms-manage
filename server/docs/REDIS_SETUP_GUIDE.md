# 🚀 QUICK START - REDIS DEPLOYMENT GUIDE

## TL;DR

```bash
# 1. Install Redis
docker run -d --name api-facebook-redis -p 6379:6379 redis:7-alpine

# 2. Update .env
echo "REDIS_ENABLED=true" >> .env

# 3. Restart server
npm run dev

# 4. Verify logs
# ✅ Look for: "Redis Distributed Lock ready"
# ❌ NOT: "Using InMemory lock (single-instance only)"
```

---

## Detailed Setup

### Option 1: Docker (Recommended)

```bash
# Basic Redis
docker run -d \
  --name api-facebook-redis \
  -p 6379:6379 \
  redis:7-alpine

# With persistence
docker run -d \
  --name api-facebook-redis \
  -p 6379:6379 \
  -v redis-data:/data \
  redis:7-alpine redis-server --appendonly yes

# With password
docker run -d \
  --name api-facebook-redis \
  -p 6379:6379 \
  redis:7-alpine redis-server --requirepass yourpassword

# Update .env
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=yourpassword  # If using password
REDIS_ENABLED=true
```

### Option 2: Ubuntu/Debian

```bash
# Install
sudo apt-get update
sudo apt-get install redis-server

# Start
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Verify
redis-cli ping  # Should return "PONG"

# Update .env
REDIS_ENABLED=true
```

### Option 3: macOS (Homebrew)

```bash
# Install
brew install redis

# Start
brew services start redis

# Verify
redis-cli ping  # Should return "PONG"

# Update .env
REDIS_ENABLED=true
```

---

## Production Configuration

### Docker Compose (Recommended for Production)

```yaml
# docker-compose.yml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 3

  app:
    build: ./server
    environment:
      - REDIS_URL=redis://redis:6379
      - REDIS_PASSWORD=${REDIS_PASSWORD}
      - REDIS_ENABLED=true
    depends_on:
      - redis
    deploy:
      replicas: 3  # Multi-instance deployment!

volumes:
  redis-data:
```

```bash
# Start
docker-compose up -d

# Scale app
docker-compose up -d --scale app=5
```

---

## Verification

### Check Redis Connection

```bash
# Using redis-cli
redis-cli ping
# Expected: PONG

# Check server info
redis-cli info server
```

### Check Application Logs

```bash
# Look for success message
✅ Redis Distributed Lock ready

# NOT this warning
⚠️ Using InMemory lock (single-instance only)
```

### Test Distributed Lock

```bash
# Terminal 1: Start first instance
npm run dev

# Terminal 2: Start second instance (different port)
PORT=5001 npm run dev

# Both should log:
# ✅ Redis Distributed Lock ready

# Check Redis for active locks
redis-cli KEYS "lock:*"
```

---

## Troubleshooting

### Redis Connection Refused

```bash
# Check if Redis is running
redis-cli ping

# If not running
sudo systemctl start redis-server  # Linux
brew services start redis          # macOS
docker start api-facebook-redis    # Docker
```

### Application Falls Back to InMemory

**Symptoms:**

```
⚠️ Using InMemory lock (single-instance only)
```

**Solutions:**

1. **Check REDIS_ENABLED**

   ```bash
   # .env should have:
   REDIS_ENABLED=true
   ```
2. **Check REDIS_URL**

   ```bash
   # Default
   REDIS_URL=redis://localhost:6379

   # With Docker network
   REDIS_URL=redis://redis:6379
   ```
3. **Check Redis Password**

   ```bash
   # If Redis requires auth
   REDIS_PASSWORD=yourpassword
   ```
4. **Check Firewall**

   ```bash
   # Allow port 6379
   sudo ufw allow 6379  # Ubuntu
   ```

### Lock Acquisition Failures

**Check Redis logs:**

```bash
# Docker
docker logs api-facebook-redis

# System service
sudo journalctl -u redis-server
```

**Common issues:**

- Memory limit reached
- Too many connections
- Network latency

---

## Performance Tuning

### Redis Configuration

```bash
# /etc/redis/redis.conf (Linux)
# or via Docker command

# Max memory (adjust based on your needs)
maxmemory 256mb
maxmemory-policy allkeys-lru

# Connection timeout
timeout 300

# Max clients
maxclients 10000

# Persistence (for production)
save 900 1
save 300 10
save 60 10000
appendonly yes
```

### Application Configuration

```env
# .env

# Increase lock TTL for slow operations (milliseconds)
LOCK_TTL=60000  # 60 seconds

# Adjust retry settings (if exposed)
LOCK_RETRY_DELAY=100
LOCK_MAX_RETRIES=30
```

---

## Monitoring

### Redis Metrics

```bash
# Real-time monitoring
redis-cli --stat

# Detailed info
redis-cli info all

# Check memory usage
redis-cli info memory

# Check connected clients
redis-cli CLIENT LIST
```

### Application Metrics

**Watch for these log entries:**

```
✅ Distributed lock acquired: SCHEDULED_POST_PUBLISHING
✅ Operation succeeded after N retries
🔓 Distributed lock released: SCHEDULED_POST_PUBLISHING
⏱️ Lock acquisition timeout for SCHEDULED_POST_PUBLISHING
```

**Alert on:**

- Lock acquisition timeout
- Lock release failures
- Redis connection errors

---

## Rollback (Emergency)

If Redis causes issues:

```env
# .env
REDIS_ENABLED=false
```

Server will immediately fall back to InMemory lock.

⚠️ **WARNING:** This makes multi-instance deployment UNSAFE!

---

## Production Checklist

- [ ] Redis installed and running
- [ ] Redis persistence enabled (`appendonly yes`)
- [ ] Redis password set (production)
- [ ] `REDIS_ENABLED=true` in .env
- [ ] Application logs show "Redis Distributed Lock ready"
- [ ] Tested with 2+ app instances
- [ ] Monitoring/alerts configured
- [ ] Backup/restore procedure documented

---

## Resources

- [Redis Documentation](https://redis.io/docs/)
- [ioredis GitHub](https://github.com/luin/ioredis)
- [Distributed Locks with Redis](https://redis.io/docs/manual/patterns/distributed-locks/)

---

**Last Updated:** January 19, 2026
**Status:** Production Ready ✅
