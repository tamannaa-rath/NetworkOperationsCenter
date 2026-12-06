CREATE TABLE IF NOT EXISTS metrics (
  id SERIAL PRIMARY KEY,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  cpu_usage NUMERIC(5, 2) NOT NULL CHECK (cpu_usage >= 0 AND cpu_usage <= 100),
  memory_usage NUMERIC(5, 2) NOT NULL CHECK (memory_usage >= 0 AND memory_usage <= 100),
  disk_usage NUMERIC(5, 2) NOT NULL CHECK (disk_usage >= 0 AND disk_usage <= 100),
  network_throughput NUMERIC(12, 2) NOT NULL CHECK (network_throughput >= 0),
  latency NUMERIC(10, 2) NOT NULL CHECK (latency >= 0),
  packet_loss NUMERIC(5, 2) NOT NULL CHECK (packet_loss >= 0 AND packet_loss <= 100),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metrics_device_recorded_at
  ON metrics (device_id, recorded_at DESC);