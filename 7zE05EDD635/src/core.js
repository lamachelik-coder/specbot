import {Client,GatewayIntentBits,Partials,EmbedBuilder,PermissionFlagsBits as P,MessageFlags,ChannelType} from 'discord.js';
import {get,set,run,now,cooldown} from './db.js';
export {P,ChannelType};
export const GUILD=process.env.GUILD_ID;
export const ids=s=>(s||'').split(',').map(x=>x.trim()).filter(x=>/^\d+$/.test(x));
export const backup=process.env.BACKUP_MESSAGES==='true';
export const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildModeration,GatewayIntentBits.GuildMessages,...(backup?[GatewayIntentBits.MessageContent]:[])],partials:[Partials.Message,Partials.Channel],allowedMentions:{parse:[]}});
export const e=(title,description='')=>new EmbedBuilder().setColor(0x219b88).setTitle(title).setDescription(description||'❄️').setFooter({text:'🎄 Снежок • Зимний городок'}).setTimestamp();
export const short=(s,n=1000)=>String(s||'—').slice(0,n);
export async function answer(i,content,priv=true){const body=typeof content==='string'?{content:short(content,1950)}:{embeds:[content]};if(i.deferred)return i.editReply(body);if(i.replied)return i.followUp({...body,...(priv?{flags:MessageFlags.Ephemeral}:{})});return i.reply({...body,...(priv?{flags:MessageFlags.Ephemeral}:{})});}
export function owner(m){return m.id===m.guild.ownerId||ids(process.env.OWNER_IDS).includes(m.id);}
export function need(m,permission){if(!m.permissions.has(permission))throw Error('Недостаточно прав Discord для этого действия.');}
export async function actor(i){return i.guild.members.fetch({user:i.user.id,force:true});}
export async function staff(i,permission){const m=await actor(i);need(m,permission);return m;}
export async function target(i,id,botCheck=true){const m=await actor(i),t=await i.guild.members.fetch({user:id,force:true});if(t.id===m.id||t.id===i.guild.ownerId||t.id===client.user.id)throw Error('Нельзя применить это действие к себе, владельцу или боту.');if(m.id!==i.guild.ownerId&&t.roles.highest.comparePositionTo(m.roles.highest)>=0)throw Error('Участник должен быть ниже твоей высшей роли.');if(botCheck){const me=await i.guild.members.fetchMe();if(t.roles.highest.comparePositionTo(me.roles.highest)>=0)throw Error('Подними роль бота выше роли участника.');}return t;}
export function roleCheck(m,me,r){if(!r||r.managed||r.id===m.guild.id)throw Error('Роль недоступна.');if(r.comparePositionTo(me.roles.highest)>=0)throw Error('Роль должна быть ниже роли бота.');if(m.id!==m.guild.ownerId&&r.comparePositionTo(m.roles.highest)>=0)throw Error('Роль должна быть ниже твоей роли.');}
export async function log(g,title,body){try{const c=await g.channels.fetch(get('logs'));if(c?.isTextBased())await c.send({embeds:[e(title,short(body,3900))]});}catch(err){console.warn('Журнал:',err.message);}}
export async function record(i,uid,kind,reason){run('INSERT INTO actions(uid,mod,kind,reason,ts) VALUES(?,?,?,?,?)',uid,i.user.id,kind,reason,now());await log(i.guild,kind,`Участник: <@${uid}>\nСотрудник: <@${i.user.id}>\n${short(reason,3000)}`);}
const active=new Set();
export async function exclusive(key,fn){if(active.has(key))throw Error('Действие уже выполняется. Подожди.');active.add(key);try{return await fn();}finally{active.delete(key);}}
export function rate(i,key='command',seconds=2){cooldown(i.user.id,key,seconds);}
export function textChannel(i){if(i.channel?.type!==ChannelType.GuildText)throw Error('Нужен обычный текстовый канал, не ветка.');return i.channel;}
export function configRoles(key,env){return [...new Set([...get(key,[]),...ids(process.env[env])])];}
