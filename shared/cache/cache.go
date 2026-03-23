package cache

import (
	"context"
	"encoding/json"
	"log"
	"os"
	"time"

	"github.com/redis/go-redis/v9"
)

var Client *redis.Client
var ctx = context.Background()

func Init() {
	addr := os.Getenv("REDIS_ADDR")
	if addr == "" {
		addr = "redis:6379"
	}
	Client = redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: os.Getenv("REDIS_PASSWORD"),
		DB:       0,
	})
	if err := Client.Ping(ctx).Err(); err != nil {
		log.Printf("Redis connection failed (caching disabled): %v", err)
		Client = nil
		return
	}
	log.Println("Redis connected")
}

func Get(key string, dest interface{}) bool {
	if Client == nil {
		return false
	}
	val, err := Client.Get(ctx, key).Result()
	if err != nil {
		return false
	}
	return json.Unmarshal([]byte(val), dest) == nil
}

func Set(key string, value interface{}, ttl time.Duration) {
	if Client == nil {
		return
	}
	data, err := json.Marshal(value)
	if err != nil {
		return
	}
	Client.Set(ctx, key, data, ttl)
}

func Del(keys ...string) {
	if Client == nil {
		return
	}
	Client.Del(ctx, keys...)
}

func Close() {
	if Client != nil {
		Client.Close()
	}
}
