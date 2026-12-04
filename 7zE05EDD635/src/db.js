import 'dotenv/config';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const path=process.env.DATABASE_PATH||'./data/bot.sqlite';
mkdirSync(dirname(path),{recursive:true});
export const db=new DatabaseSync(path);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS actions(id INTEGER PRIMARY KEY,uid TEXT,mod TEXT,kind TEXT,reason TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS xp(uid TEXT PRIMARY KEY,value INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS cooldowns(k TEXT PRIMARY KEY,ts INTEGER);
CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY,uid TEXT,channel TEXT UNIQUE,state TEXT,claimed TEXT,opened INTEGER,closed INTEGER,rating INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_ticket ON tickets(uid) WHERE state='open';
CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,uid TEXT,kind TEXT,body TEXT,state TEXT,mod TEXT,ts INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_application ON applications(uid) WHERE state='pending';
CREATE TABLE IF NOT EXISTS polls(id INTEGER PRIMARY KEY,channel TEXT,message TEXT,question TEXT,options TEXT,ends INTEGER,state TEXT);
CREATE TABLE IF NOT EXISTS votes(pid INTEGER,uid TEXT,choice INTEGER,PRIMARY KEY(pid,uid));
CREATE TABLE IF NOT EXISTS giveaways(id INTEGER PRIMARY KEY,channel TEXT,message TEXT,prize TEXT,ends INTEGER,state TEXT,winner TEXT);
CREATE TABLE IF NOT EXISTS entries(gid INTEGER,uid TEXT,PRIMARY KEY(gid,uid));
CREATE TABLE IF NOT EXISTS channels(id TEXT PRIMARY KEY,body TEXT,deleted INTEGER DEFAULT 0,restored TEXT);
CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,channel TEXT,uid TEXT,name TEXT,body TEXT,attachments TEXT,created INTEGER,deleted INTEGER DEFAULT 0,restored INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS locks(channel TEXT PRIMARY KEY,old TEXT);
CREATE TABLE IF NOT EXISTS wishes(id INTEGER PRIMARY KEY,uid TEXT,body TEXT,ts INTEGER);
`);
export const run=(q,...args)=>db.prepare(q).run(...args);
export const one=(q,...args)=>db.prepare(q).get(...args);
export const all=(q,...args)=>db.prepare(q).all(...args);
export const now=()=>Math.floor(Date.now()/1000);
export const get=(k,fallback=null)=>{const r=one('SELECT v FROM settings WHERE k=?',k);return r?JSON.parse(r.v):fallback;};
export const set=(k,v)=>run('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,JSON.stringify(v));
export function tx(fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}
export function xp(uid){return one('SELECT value FROM xp WHERE uid=?',uid)?.value||0;}
export function addXP(uid,amount){run('INSERT INTO xp VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET value=MAX(0,value+excluded.value)',uid,Math.max(0,amount));}
export function changeXP(uid,amount){run('INSERT OR IGNORE INTO xp VALUES(?,0)',uid);run('UPDATE xp SET value=MAX(0,value+?) WHERE uid=?',amount,uid);}
export function cooldown(uid,key,seconds){const k=uid+':'+key,t=now(),r=one('SELECT ts FROM cooldowns WHERE k=?',k);if(r&&t-r.ts<seconds)throw Error(`Подожди ещё ${seconds-(t-r.ts)} сек.`);run('INSERT INTO cooldowns VALUES(?,?) ON CONFLICT(k) DO UPDATE SET ts=excluded.ts',k,t);}
