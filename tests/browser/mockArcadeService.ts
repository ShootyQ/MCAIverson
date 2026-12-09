import { mockAssignments } from "./mockAssignments";
import { mockUnhomework } from "./mockUnhomework";
import { mockWordPractice } from "./mockWordPractice";
import type { Page } from "@playwright/test";
export async function mockArcadeService(page: Page) {
  await mockWordPractice(page);
  await mockAssignments(page);
  await mockUnhomework(page);
  await page.route("**/src/arcadeService.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 let cb;let user=JSON.parse(sessionStorage.getItem('mock-student')||'null');
 const profiles={fox:{uid:'fox',username:'littlefox',active:true},owl:{uid:'owl',username:'wiseowl',active:true},inactive:{uid:'inactive',username:'inactive',active:false}};
 export function observePlayerAuth(fn){const notify=()=>fn(JSON.parse(sessionStorage.getItem('mock-student')||'null'));window.addEventListener('mock-auth-changed',notify);queueMicrotask(notify);return()=>window.removeEventListener('mock-auth-changed',notify)};
 export async function studentSignIn(username,password){if(password!=='classroom123'||!profiles[username])throw Error('That username or password did not work.');user={uid:username};sessionStorage.setItem('mock-student',JSON.stringify(user));window.dispatchEvent(new Event('mock-auth-changed'))}
 export async function studentSignOut(){user=null;sessionStorage.removeItem('mock-student');window.dispatchEvent(new Event('mock-auth-changed'))}
 export async function loadStudentResults(uid){if(localStorage.getItem('mock-denyResults'))throw Error('Could not load student results.');const saved=JSON.parse(localStorage.getItem('mock-state:'+uid)||'{}');return {state:saved.state||{},savedAt:saved.updatedAt||null,scores:Object.values(JSON.parse(localStorage.getItem('mock-scores')||'{}')).filter(s=>s.uid===uid).map(s=>({...s,updatedAt:s.updatedAt||null}))}}
 export async function loadPlayer(uid){if(localStorage.getItem('mock-deny'))throw Error('Classroom database access is not ready.');return profiles[uid]||null}
 export async function loadArcade(uid){if(localStorage.getItem('mock-denyState'))throw Error('Classroom database access is not ready.');return JSON.parse(localStorage.getItem('mock-state:'+uid)||'{}').state?JSON.parse(localStorage.getItem('mock-state:'+uid)):{state:{},revision:0}}
 export async function saveArcade(uid,state,revision){if(localStorage.getItem('mock-saveFail'))throw Error('Could not save game.');const current=await loadArcade(uid);if(current.revision!==revision)throw Error('This profile was updated on another device.');localStorage.setItem('mock-state:'+uid,JSON.stringify({state,revision:revision+1}));return revision+1}
 export async function saveScore(player,game,value,board){if(localStorage.getItem('mock-scoreFail'))throw Error('Could not save score.');const scores=JSON.parse(localStorage.getItem('mock-scores')||'{}');const key=player.uid+'_'+game+'_'+board;const old=scores[key];if(!old||(game==='trials'?value<old.value:value>old.value))scores[key]={uid:player.uid,username:player.username,game,value,board};localStorage.setItem('mock-scores',JSON.stringify(scores))}
 export async function loadScores(game,board){return Object.values(JSON.parse(localStorage.getItem('mock-scores')||'{}')).filter(s=>s.game===game&&s.board===board)}
 export async function listPlayers(){return Object.values(profiles)}
 export async function createPlayer(username){if(profiles[username])throw Error('Username already taken.');profiles[username]={uid:username,username,active:true};return profiles[username]}
 export async function setPlayerActive(uid,active){profiles[uid].active=active}
 export function arcadeError(error){return error.message||'Something went wrong.'}
 `,
    }),
  );
}
