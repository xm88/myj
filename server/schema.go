// SQLite 存档结构：账号、角色、熟练、物品、灵伴、派遣、任务、交易、公会、邮件与世界状态。

package main

// schema 兼容旧 SQLite 存档的建表语句；金额、物品与任务分表持久化。
const schema = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_guest INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  level INTEGER NOT NULL,
  exp INTEGER NOT NULL,
  map_id TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  hp REAL NOT NULL,
  mp REAL NOT NULL,
  gold INTEGER NOT NULL,
  weapon_type TEXT NOT NULL,
  skill_loadout TEXT NOT NULL,
  attributes TEXT NOT NULL DEFAULT '{}',
  race TEXT NOT NULL DEFAULT 'human',
  flags TEXT NOT NULL DEFAULT '{}',
  buffs TEXT NOT NULL DEFAULT '[]',
  mount_preview TEXT NOT NULL DEFAULT '',
  title_id TEXT NOT NULL DEFAULT '',
  pledge_to TEXT NOT NULL DEFAULT '',
  bond_with TEXT NOT NULL DEFAULT '',
  daybook TEXT NOT NULL DEFAULT '{}',
  dye_id TEXT NOT NULL DEFAULT '',
  marks TEXT NOT NULL DEFAULT '[]',
  manual TEXT NOT NULL DEFAULT '{}',
  regard TEXT NOT NULL DEFAULT '{}',
  trail TEXT NOT NULL DEFAULT '{}',
  cast_at INTEGER NOT NULL DEFAULT 0,
  sash_id TEXT NOT NULL DEFAULT '',
  looks TEXT NOT NULL DEFAULT '[]',
  hearth TEXT NOT NULL DEFAULT '{}',
  folio TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS player_tracks (
  player_id TEXT NOT NULL,
  track TEXT NOT NULL,
  level INTEGER NOT NULL,
  exp INTEGER NOT NULL,
  PRIMARY KEY (player_id, track)
);

CREATE TABLE IF NOT EXISTS player_items (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  count INTEGER NOT NULL,
  location TEXT NOT NULL,
  extra TEXT,
  bin TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_player ON player_items(player_id, location);

CREATE TABLE IF NOT EXISTS player_pets (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  level INTEGER NOT NULL,
  exp INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  growth REAL NOT NULL DEFAULT 1,
  roots TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '',
  loyalty INTEGER NOT NULL DEFAULT 0,
  vigor INTEGER NOT NULL DEFAULT 0,
  deployed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pet_dispatch (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  player_pet_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  duration_id TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  status TEXT NOT NULL,
  result TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS player_quests (
  player_id TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  status TEXT NOT NULL,
  progress TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, quest_id)
);

CREATE TABLE IF NOT EXISTS market_orders (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL,
  buyer_id TEXT,
  snapshot TEXT NOT NULL,
  price INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_status ON market_orders(status);

CREATE TABLE IF NOT EXISTS guilds (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  leader_id TEXT NOT NULL,
  level INTEGER NOT NULL,
  exp INTEGER NOT NULL,
  notice TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guild_members (
  guild_id TEXT NOT NULL,
  player_id TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL,
  contrib INTEGER NOT NULL DEFAULT 0,
  roll_day INTEGER NOT NULL DEFAULT 0,
  joined_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS mail (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  attachments TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  claimed INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  sender TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS friends (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL,
  to_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS world_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dispatch_player ON pet_dispatch(player_id, status);
CREATE INDEX IF NOT EXISTS idx_mail_player ON mail(player_id, created_at);
CREATE INDEX IF NOT EXISTS idx_friends_pair ON friends(from_id, to_id);
CREATE INDEX IF NOT EXISTS idx_chat_channel ON chat_messages(channel, created_at);

CREATE TABLE IF NOT EXISTS stalls (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL UNIQUE,
  map_id TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  title TEXT NOT NULL,
  sign TEXT NOT NULL DEFAULT '',
  open INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stall_map ON stalls(map_id, open);

CREATE TABLE IF NOT EXISTS stall_goods (
  id TEXT PRIMARY KEY,
  stall_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  count INTEGER NOT NULL,
  price INTEGER NOT NULL,
  extra TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stall_goods ON stall_goods(stall_id);

CREATE TABLE IF NOT EXISTS expeditions (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  template_version INTEGER NOT NULL,
  status TEXT NOT NULL,
  stage TEXT NOT NULL,
  choice_id TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  weather_id TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  claimed_at INTEGER,
  template_snapshot TEXT NOT NULL DEFAULT '',
  reward_id TEXT NOT NULL DEFAULT '',
  reward_version INTEGER NOT NULL DEFAULT 1,
  reward_snapshot TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_expeditions_player ON expeditions(player_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_expeditions_active_template
  ON expeditions(player_id, template_id)
  WHERE status NOT IN ('claimed', 'abandoned');

CREATE TABLE IF NOT EXISTS expedition_objectives (
  id TEXT PRIMARY KEY,
  expedition_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  objective_key TEXT NOT NULL,
  type TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  need INTEGER NOT NULL,
  current INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL DEFAULT '',
  map_id TEXT NOT NULL DEFAULT '',
  node_id TEXT NOT NULL DEFAULT '',
  node_kind TEXT NOT NULL DEFAULT '',
  monster_id TEXT NOT NULL DEFAULT '',
  npc_id TEXT NOT NULL DEFAULT '',
  item_id TEXT NOT NULL DEFAULT '',
  pet_id TEXT NOT NULL DEFAULT '',
  UNIQUE (expedition_id, objective_key)
);
CREATE INDEX IF NOT EXISTS idx_expedition_objectives_exp ON expedition_objectives(expedition_id, stage);

CREATE TABLE IF NOT EXISTS expedition_dispatch_links (
  expedition_id TEXT NOT NULL,
  dispatch_id TEXT NOT NULL UNIQUE,
  player_pet_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (expedition_id, dispatch_id)
);

CREATE TABLE IF NOT EXISTS expedition_events (
  id TEXT PRIMARY KEY,
  expedition_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  event_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (expedition_id, event_key)
);
CREATE INDEX IF NOT EXISTS idx_expedition_events_player ON expedition_events(player_id, created_at);

CREATE TABLE IF NOT EXISTS expedition_claims (
  id TEXT PRIMARY KEY,
  expedition_id TEXT NOT NULL UNIQUE,
  player_id TEXT NOT NULL,
  reward_id TEXT NOT NULL,
  rewards TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_expedition_claims_player ON expedition_claims(player_id, created_at);
`
