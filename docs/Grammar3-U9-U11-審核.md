# Grammar 3 U9–U11 題庫審核（國三 L18、L19、L20 複習／段考單元）

2026-12-14 · Habitat 遊戲部

三個單元依 Notion 的 L18、L19、L20 教案、練習卷與老師版答案出好，各有單選 15 題、克漏字 5 格、閱讀測驗 4 題；目前只在開發分支 `claude/youthful-gates-6tmjf0`，審過才上線。`python3 tools/check_bank.py` 通過，`node tools/e2e/lesson.js JH3 9,10,11` 機器人整堂課跑完沒有問題。

每個表格的「正解」欄就是正確答案；遊戲會自動打亂選項順序。克漏字每一格在 Battle 中會以它所在的那一句單獨出題。要改的題目，直接告訴我題號與改法即可。

## 先請裁示的三件事

- **這三課是複習課，不是單一文法點。** `docs/國中文法題庫規劃.md` 第 5 行原本寫「複習課／段考特訓（L18–L22）不列為單元，其題目已併入對應單元」。這次照 11/19 的裁示把 L18–L20 做成獨立單元 U9–U11，方便段考前整份練。若同意，我會把那一行改成「L18–L20 另列為 Grammar 3 U9–U11 複習單元」；若不同意，就把這三個單元從題庫刪掉，不影響 U1–U8。
- **題目來源都在 Notion，不另造文法點。** 單選題改寫自各課練習卷與回家作業（教案裡的改寫題、改錯題改成填空選擇；「哪一句正確」這種題型遊戲格式不支援，改成同考點的填空題）。克漏字短文與閱讀文章是新寫的，考點不超出該課範圍。
- **L19 的「段考加練卷（國一／國二）」與 L20 的 Part A/B 課本衝刺**是翰林課本範圍，沒有放進來。要的話另開單元。

## U9 兩學期文法大統整：五大家族（L18，12/29）

遊戲內單元名稱：Grammar Review: The Five Families

來源：L18 教案 Part B 課堂測驗 18 題（A 單選 6、B 填空 5、C 改寫 4、D 改錯 3）＋回家作業 15 題

### 單選 15 題

| # | 題目 | 正解 | 誘答 | 考點 |
| --- | --- | --- | --- | --- |
| 1 | When I got home, my sister ＿＿＿ a bath. | **was taking** | takes ／ took ／ has taken | ①時態：過去進行 when |
| 2 | I have lived in Zhubei ＿＿＿ 2020. | **since** | for ／ in ／ ago | ①時態：since + 完成式 |
| 3 | This song sounds ＿＿＿. | **beautiful** | beautifully ／ beauty ／ more beautifully | ④修飾：連綴動詞 + Adj |
| 4 | My dad gave up ＿＿＿ last year. | **smoking** | smoke ／ to smoke ／ smoked | ②動詞：give up + V-ing |
| 5 | The cake ＿＿＿ by my mom yesterday. | **was made** | made ／ is made ／ was making | ②動詞：過去被動 |
| 6 | Nobody likes rainy days, ＿＿＿? | **do they** | don't they ／ does he ／ doesn't it | ③附加問句：Nobody → they |
| 7 | Mr. Lin ＿＿＿ at this school for ten years. | **has taught** | taught ／ is teaching ／ teaches | ①時態：for ten years 完成式 |
| 8 | Please remember ＿＿＿ off the lights when you leave. | **to turn** | turning ／ turn ／ turned | ②動詞：remember to V |
| 9 | The boy hurt ＿＿＿ when he fell off the bike. | **himself** | him ／ his ／ he | ③代名詞：反身 |
| 10 | My uncle bought me a bike. = My uncle bought a bike ＿＿＿ me. | **for** | to ／ with ／ at | ⑤改寫：bought … for me |
| 11 | The box is so heavy that I can't carry it. = The box is too heavy for me ＿＿＿. | **to carry** | to carry it ／ carrying ／ carry | ⑤改寫：so…that → too…to（不留 it） |
| 12 | People speak English in many countries. = English ＿＿＿ in many countries. | **is spoken** | speaks ／ is speaking ／ was spoke | ②改寫：主動 → 被動 |
| 13 | "Where is Ivy?" "She has ＿＿＿ to Japan. She'll be back next week." | **gone** | been ／ go ／ going | ②動詞：been / gone |
| 14 | You had better ＿＿＿ home now. It's getting dark. | **go** | to go ／ going ／ went | ⑤助動詞：had better + 原形 |
| 15 | I enjoy ＿＿＿ in summer. | **swimming** | to swim ／ swim ／ swam | ②動詞：enjoy + V-ing |

### 克漏字：A Letter from Zhubei

Dear Grandma, I [1] in Zhubei since 2020, and I love it here. Last week our class [2] to the science museum by Mr. Lin. The robots there looked [3]!

My friend Amy enjoys [4] about space, so she asked the guide many questions. Nobody wanted to leave at five o'clock, [5]? I hope you can visit us soon. Love, Kevin

| 格 | 正解 | 誘答 |
| --- | --- | --- |
| [1] | **have lived** | lived ／ am living ／ live |
| [2] | **was taken** | took ／ is taken ／ has taken |
| [3] | **amazing** | amazingly ／ amaze ／ more amazingly |
| [4] | **reading** | to read ／ read ／ reads |
| [5] | **did they** | didn't they ／ did we ／ do they |

### 閱讀測驗：Grammar Doctor Day

Last Friday was Grammar Doctor Day in Ms. Lin's class. First, every student took a test with eighteen questions from five grammar families: tenses, verbs, pronouns, adjectives and adverbs, and connectors with helping verbs. After the test, the students checked their own answers with a red pen and counted the mistakes in each family.

Then the students worked in pairs. A student who got a question right became the "doctor" for a partner who got it wrong. Kevin's weakest family was verbs. He wrote "The soup smells well," but his doctor, Amy, explained that verbs like smell, taste and sound are followed by an adjective, so the sentence should be "The soup smells good."

At the end of the class, everyone wrote down their three weakest families and two example sentences for each one. Ms. Lin said, "A good doctor finds the problem first. Circle the clues, find the family, and then use the rule. Don't guess by feeling."

| # | 題目 | 正解 | 誘答 |
| --- | --- | --- | --- |
| 1 | What did the students do right after the test? | **They checked their own answers and counted their mistakes.** | They went home early. ／ They wrote a letter to Ms. Lin. ／ They took a second test. |
| 2 | Why did Amy become Kevin's doctor? | **She got the question right and he got it wrong.** | She is older than Kevin. ／ She is the class leader. ／ Ms. Lin chose her by chance. |
| 3 | What was wrong with Kevin's sentence "The soup smells well"? | **Smell is followed by an adjective, so it should be "good."** | Soup cannot smell. ／ He should use "smelled." ／ The sentence needs "very." |
| 4 | What does Ms. Lin want her students to do when they answer a grammar question? | **Find the clues and the family, then use the rule.** | Guess by feeling. ／ Ask a doctor every time. ／ Write three sentences first. |

## U10 Phase 4 綜合模擬：L13–L17（L19，1/5）

遊戲內單元名稱：Phase 4 Mock Test: Passive, so/too/enough, as...as, Modals

來源：L19 教案 Part B 30 題模擬（A 單選 10、B 填空 8、C 改寫 8、D 改錯 4）＋回家作業 15 題；高風險題 4、15、21、24、29 都保留

### 單選 15 題

| # | 題目 | 正解 | 誘答 | 考點 |
| --- | --- | --- | --- | --- |
| 1 | The windows ＿＿＿ every Friday. | **are cleaned** | clean ／ were cleaning ／ cleaned | L13/14 現在被動 |
| 2 | The new library will ＿＿＿ next year. | **be built** | build ／ built ／ be building | L14 未來被動 will be + p.p. |
| 3 | Our homework has ＿＿＿ by Ms. Chen. | **been checked** | checked ／ be checked ／ checking | L14 完成被動 has been + p.p. |
| 4 | The water is too cold ＿＿＿. | **to swim in** | to swim in it ／ that we swim ／ for swimming in it | L15 too…to（介系詞保留、不留 it） |
| 5 | The question was ＿＿＿ easy that everyone could answer it. | **so** | too ／ enough ／ very | L15 so + Adj + that |
| 6 | Is Tim old ＿＿＿ to ride a scooter? | **enough** | so ／ too ／ as | L15 Adj + enough |
| 7 | My bag is not as ＿＿＿ as yours. | **heavy** | heavier ／ heaviest ／ more heavy | L16 not as + 原級 + as |
| 8 | ＿＿＿ you exercise, the healthier you will be. | **The more** | More ／ Most ／ The most | L16 The more…the 比較級 |
| 9 | It's raining. You ＿＿＿ take an umbrella. | **had better** | had better to ／ would like ／ could not | L17 had better + 原形 |
| 10 | "Would you like some juice?" "＿＿＿" | **Yes, please.** | Yes, I would like. ／ Yes, I like. ／ No, I don't. | L17 Would you like → Yes, please |
| 11 | Phones should not ＿＿＿ in class. | **be used** | use ／ used ／ be using | L14 should not be + p.p. |
| 12 | Lisa sings as ＿＿＿ as her sister. | **well** | good ／ better ／ best | L16 as + 副詞原級（well） |
| 13 | When I was only five, I ＿＿＿ already swim across the pool. | **could** | can ／ might ／ had better | L17 could 過去能力 |
| 14 | The letter was ＿＿＿ by Amy. | **written** | wrote ／ write ／ writing | L14 不規則 p.p.（written） |
| 15 | Jack is ＿＿＿ than any other boy in his class. | **taller** | the tallest ／ tall ／ as tall | L16 比較級 than any other |

### 克漏字：The New Bridge

Last year a new bridge [1] over the river near our school. Before that, the old bridge was [2] narrow that two cars could not pass at the same time. Now the new one is wide [3] for buses and bikes.

My grandpa says the river is not as clean [4] it was fifty years ago, but it [5] get cleaner if people stop throwing trash into it. We had better start with our own school.

| 格 | 正解 | 誘答 |
| --- | --- | --- |
| [1] | **was built** | built ／ is building ／ has built |
| [2] | **so** | too ／ enough ／ very |
| [3] | **enough** | so ／ too ／ as |
| [4] | **as** | than ／ so ／ like |
| [5] | **might** | mights ／ had better ／ would like |

### 閱讀測驗：Sports Day Notice

Dear students, our Sports Day will be held on Friday, January 8. The games will start at 8:30, so you had better arrive at school before 8:00. The playground was painted last week, and the new lines can be seen clearly now.

This year the relay race is open to everyone. You do not have to be as fast as a professional runner; you only have to be fast enough to finish your part. The tug-of-war rope was too short last year for two big teams to hold, so a longer rope has been bought.

Lunch will be given out at 12:00 in the gym. If it rains, the games might be moved to the following Friday. Please check the school website that morning. The more students join, the more fun we will have!

| # | 題目 | 正解 | 誘答 |
| --- | --- | --- | --- |
| 1 | What time should students arrive at school on Sports Day? | **before 8:00** | at 8:30 ／ at 12:00 ／ on the following Friday |
| 2 | Why has a longer rope been bought? | **Last year's rope was too short for two big teams.** | The old rope was painted. ／ The teams were too small. ／ The gym needed a new rope. |
| 3 | Who can join the relay race? | **everyone who is fast enough to finish their part** | only professional runners ／ only the fastest students ／ only teachers |
| 4 | What will happen if it rains on January 8? | **The games might be moved to the following Friday.** | The games will be held in the gym. ／ Sports Day will be canceled. ／ Lunch will be served earlier. |

## U11 段考週考前衝刺：學期十大陷阱（L20，1/12）

遊戲內單元名稱：The Ten Traps: Semester Review

來源：L20 教案 Part C 十大陷阱 10 題＋回家作業 15 題（Part A/B 翰林課本衝刺不在本題庫範圍）

### 單選 15 題

| # | 題目 | 正解 | 誘答 | 考點 |
| --- | --- | --- | --- | --- |
| 1 | "Where's Dad?" "He has ＿＿＿ to the supermarket. He'll be back soon." | **gone** | been ／ go ／ going | 陷阱1 been / gone |
| 2 | I ＿＿＿ my homework two hours ago. | **finished** | have finished ／ finish ／ am finishing | 陷阱2 ago 不能配完成式 |
| 3 | ＿＿＿ the phone rang, I was taking a shower. | **When** | While ／ Because ／ Although | 陷阱3 when + 過去簡單 |
| 4 | The cookies taste ＿＿＿. | **sweet** | sweetly ／ sweeter than ／ sweetness | 陷阱4 連綴動詞 + Adj |
| 5 | Do you mind ＿＿＿ the door? | **opening** | to open ／ open ／ opened | 陷阱5 mind + V-ing |
| 6 | Thank you for ＿＿＿ me. | **helping** | help ／ to help ／ helped | 陷阱6 介系詞 + V-ing |
| 7 | This house ＿＿＿ in 1980. | **was built** | built ／ is built ／ has built | 陷阱7 be + p.p. |
| 8 | Let's go to the movies, ＿＿＿? | **shall we** | don't we ／ do we ／ will we | 陷阱8 Let's → shall we |
| 9 | The box is too heavy for me ＿＿＿. | **to carry** | to carry it ／ carrying it ／ that I can't carry | 陷阱9 too…to 不留受詞 |
| 10 | You had better ＿＿＿ late. | **not be** | not to be ／ don't be ／ not being | 陷阱10 had better not + 原形 |
| 11 | Ken ＿＿＿ to Tainan last weekend. | **went** | has gone ／ goes ／ has been | 陷阱2 last weekend + 過去式 |
| 12 | Peter is afraid of ＿＿＿ in front of people. | **singing** | to sing ／ sing ／ sang | 陷阱6 afraid of + V-ing |
| 13 | Your brother can't swim, ＿＿＿? | **can he** | can't he ／ does he ／ doesn't he | 陷阱8 can't → can he |
| 14 | I ＿＿＿ Lisa since we were kids. | **have known** | knew ／ know ／ am knowing | 陷阱2 since + 完成式 |
| 15 | Nobody was late, ＿＿＿? | **were they** | weren't they ／ was he ／ wasn't it | 陷阱8 Nobody + 過去 be → were they |

### 克漏字：Exams Are Over!

Dear diary, the exams are finally over! I [1] my last test two hours ago, and now I feel free. My brother has [2] to Taichung for a camp, so the house is quiet.

[3] I was cleaning my room this morning, Mom called me for lunch. The noodles tasted [4]. In the afternoon I'm going to practice [5] the guitar for the winter concert.

| 格 | 正解 | 誘答 |
| --- | --- | --- |
| [1] | **finished** | have finished ／ finish ／ was finishing |
| [2] | **gone** | been ／ go ／ went |
| [3] | **While** | When ／ Because ／ So |
| [4] | **great** | greatly ／ well ／ more great |
| [5] | **playing** | to play ／ play ／ played |

### 閱讀測驗：A Note from Ms. Lin

Dear class, this is my last note before the winter vacation. We have studied together for a whole semester, and I have seen all of you grow. In September, many of you wrote "He has been to the store" when Dad was still at the store. Now you know the difference between been and gone.

Here are the three traps that most of you still fall into. First, "ago" and "yesterday" cannot be used with have or has. Second, verbs like taste, smell and sound are followed by adjectives, not adverbs. Third, after "had better" we use "not" and the base form, so "You had better not be late" is right.

During the vacation, please write five sentences every week with your weakest trap, and bring your school exam papers to our first class in February. The more you practice, the fewer traps will catch you. Have a wonderful vacation!

| # | 題目 | 正解 | 誘答 |
| --- | --- | --- | --- |
| 1 | What did many students get wrong in September? | **the difference between been and gone** | the spelling of "vacation" ／ the past tense of "write" ／ the date of the first class |
| 2 | Which sentence follows Ms. Lin's second rule? | **The soup tastes good.** | The soup tastes well. ／ The soup is tasting good. ／ The soup tastes goodly. |
| 3 | What does Ms. Lin ask the students to do during the vacation? | **Write five sentences a week with their weakest trap.** | Take a grammar test every day. ／ Read a note every week. ／ Visit her in February. |
| 4 | What does "The more you practice, the fewer traps will catch you" mean? | **Practicing more means making fewer mistakes.** | Traps are hard to catch. ／ Students should practice less. ／ There are fewer traps now. |
