const fs = require('fs');
const p = 'D:\\吕栋晟 25280243\\交互\\最后防线_游戏\\js\\game.js';
let s = fs.readFileSync(p, 'utf8');

const start = s.indexOf('function showFinishMenu()');
const end = s.indexOf('function makeMenuButton', start);
if (start < 0 || end < 0) throw new Error('showFinishMenu marker not found');

const replacement = `function showFinishMenu() {
\t\t\tisGame = false;
\t\t\tclearSave();
\t\t\tendMenuContainer.removeAllChildren();

\t\t\tvar bgMask = new cjs.Shape();
\t\t\tbgMask.graphics.beginFill("rgba(255, 240, 210, 0.25)").drawRect(0, 0, 1000, 600);
\t\t\tendMenuContainer.addChild(bgMask);

\t\t\tvar menu = new cjs.Container();
\t\t\tvar panel = new cjs.Shape();
\t\t\tpanel.graphics.beginFill("rgba(107, 68, 35, 0.96)").drawRoundRect(280, 130, 440, 340, 28);
\t\t\tpanel.graphics.beginStroke("#f6c26b").setStrokeStyle(4).drawRoundRect(280, 130, 440, 340, 28);

\t\t\tvar win = killedZombies >= maxZombies;
\t\t\tvar result = new lib[win ? "youWin" : "youLose"]();
\t\t\tresult.x = 500 - 175;
\t\t\tresult.y = 170;

\t\t\tvar headline = new cjs.Text(win ? "防线守住了！" : "防线被突破了", "bold 30px 'Microsoft YaHei', sans-serif", "#ffffff");
\t\t\theadline.textAlign = "center"; headline.x = 500; headline.y = 285;

\t\t\tvar stats = new cjs.Text("击杀僵尸：" + killedZombies + " / " + maxZombies, "26px 'Microsoft YaHei', sans-serif", "#ffe9b0");
\t\t\tstats.textAlign = "center"; stats.x = 500; stats.y = 335;

\t\t\tvar backBtn = makeMenuButton("返回主菜单", false);
\t\t\tbackBtn.x = 500; backBtn.y = 405;
\t\t\tbackBtn.addEventListener("click", function(){ clearGame(); });

\t\t\tmenu.addChild(panel, result, headline, stats, backBtn);
\t\t\tendMenuContainer.addChild(menu);
\t\t}
\t\t`;

s = s.slice(0, start) + replacement + s.slice(end);

const hitOld = '\t\t    homeBtn.cursor = "pointer";';
const hitNew = hitOld + '\n\t\t    var homeHit = new cjs.Shape();\n\t\t    homeHit.graphics.beginFill("#000").drawRect(-30, -30, 60, 60);\n\t\t    homeBtn.hitArea = homeHit;';
if (!s.includes(hitOld)) {
  console.log('homeBtn marker not found, hitArea skipped');
} else {
  s = s.replace(hitOld, hitNew);
}

fs.writeFileSync(p, s);
console.log('patched');
