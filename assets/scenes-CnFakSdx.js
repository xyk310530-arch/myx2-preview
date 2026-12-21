import{i as e,n as t}from"./client-CbjVRhrI.js";import{n,t as r}from"./store-Bt0GpbKl.js";function i(e){return e.split(/\n{2,}/).map(e=>e.trim()).filter(Boolean)}function a(e,t){let n=i(e);return t<=0?[]:n.slice(-t)}function o(e,t){let n=e.trim();return n.length<=t?{text:n,clipped:!1}:{text:`${n.slice(0,t)}…`,clipped:!0}}function s(e){return e.replace(/\s/g,``).length}var c={short:{label:`短（约 200 字）`,chars:200,maxTokens:400},medium:{label:`中（约 400 字）`,chars:400,maxTokens:700},long:{label:`长（约 700 字）`,chars:700,maxTokens:1100}};function l(e){let t=c[e.length]??c.medium,n=e.paragraphs.length>0?e.paragraphs.join(`

`):`（前文为空）`,r=e.basis?.text.trim()??``;return[{role:`system`,content:`你是中文小说写作助手。这是续写请求：根据场景摘要与前文，紧接前文继续写下去。保持人物口吻、人称与叙事视角一致；不写标题，不解释，不复述前文，不评论。只输出续写正文。`},{role:`user`,content:`作品：${e.workTitle||`未命名作品`}
场景：${e.sceneTitle||`未命名场景`}
场景摘要：${e.summary.trim()||`（未填写）`}
篇幅：${t.label}
${e.extra.trim()?`补充要求：${e.extra.trim()}
`:``}
前文（最后 ${e.paragraphs.length} 段）：
${n}${r?`

拆书依据（写法参考，不得照抄原句、不提及书名）：
${r}`:``}`}]}function u(e){return(c[e]??c.medium).maxTokens}async function d(e){let t=Math.max(1,Math.min(3,Math.round(e.variants))),i=[];for(let a=0;a<t;a+=1){let o=l({workTitle:e.source.workTitle,sceneTitle:e.source.sceneTitle,summary:e.summary,paragraphs:e.paragraphs,length:e.length,extra:e.extra,basis:e.basis}),s=await F({connection:e.connection,kind:`continue`,messages:o,maxTokens:u(e.length),temperature:t>1?.85:.7,signal:e.signal}),d=await r({kind:`text-continue`,source:e.source,model:s.model,originalText:e.paragraphs.join(`

`),resultText:s.text,style:`${c[e.length].label}${t>1?` · 方案 ${a+1}`:``}`,usage:s.usage,title:`续写 · ${e.source.sceneTitle||`未命名场景`}${t>1?`（${a+1}）`:``}`,basis:e.basis&&e.basis.conclusionIds.length>0?{conclusionIds:[...e.basis.conclusionIds],evidenceCount:e.basis.evidenceCount,chars:e.basis.chars}:null});await n({kind:`continue`,model:s.model,usage:s.usage,status:`success`,candidateId:d.id}),i.push(d)}return i}function f(e){let t=e.fullBook?12e3:6e3,n=[],r=0,i=0;for(let a of e.scenes){if(r>=t){i+=1;continue}let e=t-r,{text:s,clipped:c}=o(a.text,e);r+=s.length,c&&(i+=1),s&&n.push(`【${a.chapterTitle} · ${a.sceneTitle}】
${s}`)}return[{role:`system`,content:`你是中文小说的一致性核对助手。这是每次只核对一个对象的请求：只对照已写正文，找出与对象设定可能不一致的地方。不做质量打分，不新增质量检查项，不改写正文。只输出 JSON：{"overview":"一句话总览","findings":[{"title":"","kind":"人物|剧情|时间|设定|其他","quoteA":"对象设定原文","whereA":"设定位置","quoteB":"正文原文","whereB":"章节·场景","note":"为什么可能不一致"}]}。没有发现就返回空数组，不要编造。`},{role:`user`,content:`作品：${e.workTitle||`未命名作品`}
核对对象：${e.targetType===`character`?`人物`:`剧情节点`} · ${e.targetLabel}
核对范围：${e.scopeLabel}
${e.profile?`对象设定：
${e.profile}
`:``}
已写正文（${n.length} 段${i>0?`，另有 ${i} 段因长度未发送`:``}）：
${n.join(`

`)||`（还没有正文）`}`}]}function p(e,t=240){return typeof e==`string`?o(e,t).text:``}function m(e){let t=I(e),n=t&&typeof t.overview==`string`?t.overview.trim():o(e,160).text,r=t&&Array.isArray(t.findings)?t.findings:[],i=[];for(let e of r){if(!e||typeof e!=`object`)continue;let t=p(e.title,80),n=p(e.quoteB,240);if((t||n)&&(i.push({title:t||`可能不一致`,kind:p(e.kind,12)||`其他`,quoteA:p(e.quoteA,240),whereA:p(e.whereA,80),quoteB:n,whereB:p(e.whereB,80),note:p(e.note,240)}),i.length>=12))break}return{summary:n,findings:i}}async function h(e){let t=f({workTitle:e.source.workTitle,targetType:e.targetType,targetLabel:e.targetLabel,profile:e.profile,scopeLabel:e.scopeLabel,scenes:e.scenes,fullBook:e.fullBook}),i=await F({connection:e.connection,kind:`consistency`,messages:t,maxTokens:1600,temperature:.3,signal:e.signal}),a=m(i.text),o={targetLabel:e.targetLabel,scopeLabel:e.scopeLabel,summary:a.summary,findings:a.findings},s=await r({kind:`consistency-report`,source:e.source,model:i.model,originalText:e.profile,resultText:i.text,style:e.scopeLabel,usage:i.usage,report:o,title:`一致性核对 · ${e.targetLabel}`});return await n({kind:`consistency`,model:i.model,usage:i.usage,status:`success`,candidateId:s.id}),s}function g(e){return[{role:`system`,content:`你是质量检查的解释助手。这是质量解释请求：只解释用户已经看到的一条发现，说明它为什么被列出来、可能带来什么影响、可以怎么核对。不新增检查、不改变数字、不打分、不下结论；说明这只是一种读法。用 3–5 句中文回答，不加标题。`},{role:`user`,content:`作品：${e.workTitle||`未命名作品`}
发现：${e.findingTitle}
分类：${e.categoryLabel}
证据：${e.evidence}
检查口径：
${e.criteria.map(e=>`- ${e}`).join(`
`)}`}]}async function _(e){let t=g(e.payload),i=await F({connection:e.connection,kind:`explain`,messages:t,maxTokens:600,temperature:.5,signal:e.signal}),a={workId:e.payload.workId,workTitle:e.payload.workTitle,sceneId:``,sceneTitle:``,start:0,end:0,excerpt:e.payload.findingTitle},o=await r({kind:`quality-explain`,source:a,model:i.model,originalText:e.payload.evidence,resultText:i.text,style:`质量解释`,usage:i.usage,explain:e.payload,title:`质量解释 · ${e.payload.findingTitle}`});return await n({kind:`explain`,model:i.model,usage:i.usage,status:`success`,candidateId:o.id}),o}function v(e){return[{role:`system`,content:`你是中文文学阅读助手。这是阅读问答请求：用户选中了书里的一段原文，想知道这段话在说什么、可能怎么理解。只围绕这段原文回答，不编造书里没有的情节，不替用户下结论，也不改写原文。用 3–5 句中文回答：先说这段话字面上在讲什么，再给一种可能的读法，最后指出可以继续留意的地方。不加标题。`},{role:`user`,content:`书：《${e.bookTitle||`未归书`}》
${e.chapterTitle?`章节：${e.chapterTitle}
`:``}原文：${e.quote}`}]}async function y(e){let t=v(e.payload),i=await F({connection:e.connection,kind:`ask`,messages:t,maxTokens:600,temperature:.6,signal:e.signal}),a={workId:``,workTitle:e.payload.bookTitle,sceneId:``,sceneTitle:e.payload.chapterTitle,start:0,end:0,excerpt:e.payload.quote.slice(0,120)},o=await r({kind:`reading-ask`,source:a,model:i.model,originalText:e.payload.quote,resultText:i.text,style:`阅读问答`,usage:i.usage,ask:e.payload});return await n({kind:`ask`,model:i.model,usage:i.usage,status:`success`,candidateId:o.id}),o}var b=6e3;function x(e){let t=o(e.answer,b),n=e.dimensions.map(e=>`${e.name} ${e.got}/${e.max}`).join(`；`),r=e.suggestions.length?e.suggestions.map((e,t)=>`${t+1}. ${e.location} · ${e.problem}
   动作：${e.action}
   验收：${e.acceptance}`).join(`
`):`（这次没有必须修改的条目）`;return[{role:`system`,content:`你是中文小说技巧练习的补充反馈助手。这是练习补充反馈请求：规则评分已经给出，你只在它之后补充具体观察。不得重新打分，不得修改四维得分，不得建议升档或降档，不得否定规则结论，也不改写作答。只结合题目、作答、四维得分与已有修改建议，说 3–5 句：先指出一处具体的有效之处（引用作答片段），再指出一处最值得改的地方并给出可操作动作，最后补一个可以继续观察的点。不加标题，不列评分表。`},{role:`user`,content:`技法课程：${e.courseCode}
练习：${e.exerciseId} · ${e.exerciseTitle}
结果：${e.passed?`已达标`:`未达标`}，规则合计 ${e.totalScore}/${e.maxScore}
题目：
${o(e.prompt,2e3).text}

本次作答（${s(e.answer)} 字${t.clipped?`，发送前 ${b} 字`:``}）：
${t.text||`（空）`}

四维得分：${n}

规则给出的逐条建议：
${r}`}]}async function S(e){let t=x(e.payload),i=await F({connection:e.connection,kind:`craft-feedback`,messages:t,maxTokens:700,temperature:.5,signal:e.signal}),a={attemptId:e.attemptId,exerciseId:e.payload.exerciseId,courseCode:e.payload.courseCode,exerciseTitle:e.payload.exerciseTitle,prompt:o(e.payload.prompt,2e3).text,dimensions:e.payload.dimensions,totalScore:e.payload.totalScore,maxScore:e.payload.maxScore,passed:e.payload.passed,suggestionCount:e.payload.suggestions.length,answerChars:s(e.payload.answer)},c={workId:``,workTitle:``,sceneId:e.payload.exerciseId,sceneTitle:e.payload.exerciseTitle,start:0,end:0,excerpt:o(e.payload.answer,120).text},l=await r({kind:`craft-feedback`,source:c,model:i.model,originalText:e.payload.answer,resultText:i.text,style:`技法反馈`,usage:i.usage,craftFeedback:a});return await n({kind:`craft-feedback`,model:i.model,usage:i.usage,status:`success`,candidateId:l.id}),l}var C=6e3,w=4e3;function T(e){let t=e.chapters.slice(0,200).map(e=>`${e.index+1}. ${e.title}`),n=e.chapters.length>200?`
（另有 ${e.chapters.length-200} 章未列出）`:``,r=[],i=0,a=0;for(let t of e.evidence){if(i>=C){a+=1;continue}let e=C-i,{text:n,clipped:s}=o(t.quote,Math.min(240,e));i+=n.length,s&&(a+=1),n&&r.push(`【${t.chapterTitle||`未标章节`}】${n}`)}let s=[],c=0,l=0;for(let t of e.conclusions){if(c>=w){l+=1;continue}let e=w-c,n=o(`${t.title}：${t.body}`.trim(),Math.min(300,e));c+=n.text.length,n.clipped&&(l+=1),n.text&&s.push(`- ${n.text}（${t.status===`confirmed`?`已确认`:`草稿`}）`)}return[{role:`system`,content:`你是中文文学拆书的观察助手。这是整本分析请求：只根据用户已摘录的证据、已写结论与章节结构做汇总，产出三类观察：主题线索、反复出现的写法、可以补的证据。不写新的正式结论，不改任何证据，不评价用户水平，不编造书里没有的内容。只输出 JSON：{"summary":"一句话总览","themes":[{"title":"","detail":"","where":""}],"patterns":[{"title":"","detail":"","where":""}],"evidenceGaps":[{"title":"","detail":"","where":""}]}。每类 2–5 条；没有就返回空数组。`},{role:`user`,content:`书：《${e.bookTitle||`未归书`}》
章节结构（${e.chapters.length} 章）：
${t.join(`
`)||`（没有章节信息）`}${n}

已摘录证据（${e.evidence.length} 条${a>0?`，其中 ${a} 条未发送`:``}）：
${r.join(`
`)||`（还没有证据）`}

已写结论（${e.conclusions.length} 条${l>0?`，其中 ${l} 条未发送`:``}）：
${s.join(`
`)||`（还没有结论）`}`}]}function E(e,t=6){if(!Array.isArray(e))return[];let n=[];for(let r of e){if(!r||typeof r!=`object`)continue;let e=p(r.title,60),i=p(r.detail,400);if((e||i)&&(n.push({title:e||`观察`,detail:i,where:p(r.where,80)}),n.length>=t))break}return n}function D(e){let t=I(e);return{summary:t&&typeof t.summary==`string`?o(t.summary,160).text:o(e,160).text,themes:E(t?.themes),patterns:E(t?.patterns),evidenceGaps:E(t?.evidenceGaps)}}async function O(e){let t=T(e.payload),i=L(t),a=await F({connection:e.connection,kind:`book-analysis`,messages:t,maxTokens:1800,temperature:.4,signal:e.signal}),o=D(a.text),s=`整本 · ${e.payload.chapters.length} 章 · 证据 ${e.payload.evidence.length} 条 · 结论 ${e.payload.conclusions.length} 条`,c={projectId:e.payload.projectId,bookId:e.payload.bookId,bookTitle:e.payload.bookTitle,scopeLabel:s,chapterCount:e.payload.chapters.length,evidenceCount:e.payload.evidence.length,conclusionCount:e.payload.conclusions.length,sendChars:i,summary:o.summary,themes:o.themes,patterns:o.patterns,evidenceGaps:o.evidenceGaps},l={workId:``,workTitle:e.payload.bookTitle,sceneId:e.payload.bookId,sceneTitle:``,start:0,end:0,excerpt:s},u=await r({kind:`book-analysis`,source:l,model:a.model,originalText:`${s} · 约 ${i} 字`,resultText:a.text,style:`整本分析`,usage:a.usage,bookAnalysis:c});return await n({kind:`book-analysis`,model:a.model,usage:a.usage,status:`success`,candidateId:u.id}),u}var k=[`protagonist`,`antagonist`,`supporting`,`mentioned`,`other`];function A(e){return typeof e==`string`&&k.includes(e)?e:`supporting`}var j={protagonist:`主角`,antagonist:`反派`,supporting:`配角`,mentioned:`仅提及`,other:`龙套`};function M(e){let t=e.targetType===`character`?`人物`:`剧情节点`;return[{role:`system`,content:`你是中文小说开书助手。这是开书建议请求：把一条已确认的拆书结论转成开书里的一个草稿。只根据结论本身给出建议，不添加结论里没有的设定事实；草稿不会覆盖任何已有对象。只输出 JSON：${e.targetType===`character`?`{"name":"人物名","role":"protagonist|antagonist|supporting|mentioned|other","summary":"一句话简介（不超过 60 字）","detail":"性格、目标、弱点与出场建议（不超过 300 字）"}`:`{"name":"节点标题（不超过 20 字）","summary":"节点摘要（不超过 80 字）","detail":"起因、冲突、结果与它在本线中的作用（不超过 300 字）"}`}。`},{role:`user`,content:`作品：${e.workTitle||`未命名作品`}
要生成：${t}${e.plotLineTitle?`（剧情线：${e.plotLineTitle}）`:``}
拆书结论：${e.conclusionTitle}
${e.conclusionBody?`结论解释：${e.conclusionBody}
`:``}${e.conditions?`适用条件：${e.conditions}
`:``}${e.counterexamples?`反例与局限：${e.counterexamples}
`:``}${e.extra.trim()?`补充要求：${e.extra.trim()}
`:``}`}]}function N(e,t){let n=I(e),r=n&&typeof n.name==`string`?o(n.name,40).text:``,i=n&&typeof n.summary==`string`?o(n.summary,120).text:``,a=n&&typeof n.detail==`string`?o(n.detail,2e3).text:``;return!r&&!i&&!a?{name:t===`character`?`未命名人物`:`未命名节点`,role:`supporting`,summary:o(e,120).text,detail:o(e,2e3).text}:{name:r||(t===`character`?`未命名人物`:`未命名节点`),role:A(n?.role),summary:i,detail:a}}async function P(e){let t=M({workTitle:e.source.workTitle,conclusionTitle:e.conclusion.title,conclusionBody:e.conclusion.body,conditions:e.conclusion.conditions,counterexamples:e.conclusion.counterexamples,targetType:e.targetType,plotLineTitle:e.plotLineTitle,extra:e.extra}),i=await F({connection:e.connection,kind:`opening`,messages:t,maxTokens:900,temperature:.6,signal:e.signal}),a=N(i.text,e.targetType),o=e.targetType===`character`?`人物`:`剧情节点`,s={workId:e.source.workId,workTitle:e.source.workTitle,conclusionId:e.conclusion.id,conclusionTitle:e.conclusion.title,targetType:e.targetType,targetLabel:o,name:a.name,role:a.role,summary:a.summary,detail:a.detail,plotLineId:e.plotLineId,plotLineTitle:e.plotLineTitle},c=await r({kind:`opening-draft`,source:e.source,model:i.model,originalText:e.conclusion.body||e.conclusion.title,resultText:i.text,style:`${o}草稿`,usage:i.usage,opening:s,title:`开书建议 · ${o} · ${a.name}`});return await n({kind:`opening`,model:i.model,usage:i.usage,status:`success`,candidateId:c.id}),c}async function F(r){try{return await t({baseUrl:r.connection.baseUrl,model:r.connection.model,apiKey:r.connection.apiKey,messages:r.messages,maxTokens:r.maxTokens,temperature:r.temperature,signal:r.signal,timeoutMs:9e4})}catch(t){throw t instanceof e&&t.usage&&await n({kind:r.kind,model:r.connection.model,usage:t.usage,status:`failed`}),t}}function I(e){let t=e.trim().replace(/^```(?:json)?/i,``).replace(/```$/,``).trim(),n=t.indexOf(`{`),r=t.lastIndexOf(`}`);if(n<0||r<=n)return null;try{let e=JSON.parse(t.slice(n,r+1));return e&&typeof e==`object`?e:null}catch{return null}}function L(e){return e.reduce((e,t)=>e+s(t.content),0)}export{f as a,L as c,d,S as f,a as g,y as h,T as i,O as l,P as m,c as n,x as o,_ as p,v as r,s,j as t,h as u};