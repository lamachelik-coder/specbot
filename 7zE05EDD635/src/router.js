import {ActionRowBuilder,ButtonBuilder,ButtonStyle,ModalBuilder,TextInputBuilder,TextInputStyle,MessageFlags} from 'discord.js';
import {answer,client,e,GUILD,short} from './core.js';
export const definitions=[], handlers=new Map(), components=[];
export const opt=(name,type,description,required=true,extra={})=>({name,type,description,required,...extra});
export const S=(n,d,r=true,x={})=>opt(n,3,d,r,x), U=(n='участник',r=true)=>opt(n,6,'Участник',r), N=(n,d,min=1,max=100,r=true)=>opt(n,4,d,r,{min_value:min,max_value:max}), C=(n='канал',r=true)=>opt(n,7,'Текстовый канал',r,{channel_types:[0]}), R=(n='роль',r=true)=>opt(n,8,'Роль',r);
export function command(name,description,options,fn,permission){definitions.push({name,description,options,dm_permission:false,...(permission?{default_member_permissions:String(permission)}:{})});handlers.set(name,fn);}
export function group(name,description,subs,permission){definitions.push({name,description,dm_permission:false,options:subs.map(s=>({name:s.name,description:s.description,type:1,options:s.options||[]})),...(permission?{default_member_permissions:String(permission)}:{})});for(const s of subs)handlers.set(name+':'+s.name,s.fn);}
export const onComponent=(test,fn)=>components.push({test,fn});
export const button=(id,label,style=ButtonStyle.Primary)=>new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
export const row=(...buttons)=>new ActionRowBuilder().addComponents(...buttons);
export async function modal(i,id,title,fields){const m=new ModalBuilder().setCustomId(id).setTitle(title);for(const [key,label,long=false]of fields)m.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(key).setLabel(label).setStyle(long?TextInputStyle.Paragraph:TextInputStyle.Short).setRequired(true).setMaxLength(long?800:100)));await i.showModal(m);}
export const value=(i,key)=>i.fields.getTextInputValue(key).trim();
export async function sendPanel(i,embed,buttons){await i.channel.send({embeds:[embed],components:buttons});await answer(i,'✅ Панель опубликована.');}
export const str=(i,key)=>i.options.getString(key), num=(i,key)=>i.options.getInteger(key), user=(i,key='участник')=>i.options.getUser(key);
export function installRouter(){client.on('interactionCreate',async i=>{try{if(i.inGuild()&&i.guildId!==GUILD)throw Error('Бот настроен на другой сервер.');if(!i.inGuild()&&!i.customId?.startsWith('rating:'))return;if(i.isChatInputCommand()){const sub=i.options.getSubcommand(false),fn=handlers.get(i.commandName+(sub?':'+sub:''));if(!fn)throw Error('Неизвестная команда.');await fn(i);}else{const h=components.find(h=>h.test(i.customId));if(h)await h.fn(i);else if(i.isMessageComponent())await answer(i,'Эта кнопка устарела.');}}catch(err){console.error(err);try{await answer(i,e('❌ Не получилось',short(err.message,1800)));}catch{}}});}
export async function defer(i,privateReply=true){await i.deferReply(privateReply?{flags:MessageFlags.Ephemeral}:{});}
