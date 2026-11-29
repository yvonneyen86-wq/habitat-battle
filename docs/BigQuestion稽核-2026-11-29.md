# Big Question 稽核（OD1–OD5，2026-11-29）

逐一比對題庫 `bank/OD*.txt` 每個單元標題行的 Big Question 與老師 Drive 上的 Student Book 掃描（OD1–OD5 資料夾）。一個 Big Question 管兩個單元，共 45 句、90 個單元。

- 來源：各級的 Scope and Sequence 目錄頁；目錄與題庫不同、或該級目錄頁辨識不到文字時，再看該組單元前的 Big Question 開頭頁。
- 結果：**42 句一致，3 句不一致（6 個單元）**，已改成課本原句；沒有「無法核對」的項目。
- 這個欄位在遊戲裡只出現在老師端「📚 Textbook」選單元的對話框（單元名稱下方的小字），投影幕與平板都不顯示。
- `tools/check_bank.py` 已加入這 45 句課本原句，之後題庫若再寫錯會直接報錯。

| 級數 | BQ | 單元 | 題庫原本寫法 | 課本原句 | 一致 | 核對來源 |
| --- | --- | --- | --- | --- | --- | --- |
| OD1 | 1 | U1–U2 | Who are your family and friends? | Who are your family and friends? | ✅ | 目錄頁（截圖 12.13.04） |
| OD1 | 2 | U3–U4 | Where can we see colors? | Where can we see colors? | ✅ | 目錄頁（截圖 12.13.04） |
| OD1 | 3 | U5–U6 | Where do animals live? | Where do animals live? | ✅ | 目錄頁（截圖 12.13.04） |
| OD1 | 4 | U7–U8 | How are seasons different? | How are seasons different? | ✅ | 目錄頁（截圖 12.13.04） |
| OD1 | 5 | U9–U10 | How do numbers help us? | How do numbers help us? | ✅ | 目錄頁（截圖 12.13.16） |
| OD1 | 6 | U11–U12 | What do we need? | What do we need? | ✅ | 目錄頁（截圖 12.13.16） |
| OD1 | 7 | U13–U14 | Where do we live? | Where do we live? | ✅ | 目錄頁（截圖 12.13.16） |
| OD1 | 8 | U15–U16 | How can we make music? | How can we make music? | ✅ | 目錄頁（截圖 12.13.16） |
| OD1 | 9 | U17–U18 | What are living things? | What are living things? | ✅ | 目錄頁（截圖 12.13.16） |
| OD2 | 1 | U1–U2 | How are animals different from one another? | How are animals different from one another? | ✅ | 目錄 p.2 |
| OD2 | 2 | U3–U4 | How do things change? | How do things change? | ✅ | 目錄 p.2 |
| OD2 | 3 | U5–U6 | How are things different now from long ago? | How are things different now from long ago? | ✅ | 目錄 p.2 |
| OD2 | 4 | U7–U8 | How do we use numbers? | When do we use subtraction? | ❌ 已更正 | 目錄 p.2＋開頭頁 p.67 |
| OD2 | 5 | U9–U10 | How do people get along with each other? | How do people get along with each other? | ✅ | 目錄 p.4 |
| OD2 | 6 | U11–U12 | Why should we take care of the Earth? | Why should we take care of the Earth? | ✅ | 目錄 p.4 |
| OD2 | 7 | U13–U14 | How does music make us feel? | How does music make us feel? | ✅ | 目錄 p.4 |
| OD2 | 8 | U15–U16 | What makes things move? | What makes things move? | ✅ | 目錄 p.4 |
| OD2 | 9 | U17–U18 | How do we make art? | How do we make art? | ✅ | 目錄 p.4 |
| OD3 | 1 | U1–U2 | How do people have fun? | How do people have fun? | ✅ | 目錄頁（螢幕擷取畫面 141803） |
| OD3 | 2 | U3–U4 | Why do people move to new places? | Why do people move to new places? | ✅ | 目錄頁（螢幕擷取畫面 141803） |
| OD3 | 3 | U5–U6 | Why do people write poems? | Why do people write poems? | ✅ | 目錄頁（螢幕擷取畫面 141803） |
| OD3 | 4 | U7–U8 | How do we measure time? | How do we measure time? | ✅ | 目錄頁（螢幕擷取畫面 141803） |
| OD3 | 5 | U9–U10 | Where does energy come from? | Where does energy come from? | ✅ | 目錄頁（螢幕擷取畫面 141841） |
| OD3 | 6 | U11–U12 | How do people make music? | How do people make music? | ✅ | 目錄頁（螢幕擷取畫面 141841） |
| OD3 | 7 | U13–U14 | How do inventions change our lives? | How do inventions change our lives? | ✅ | 目錄頁（螢幕擷取畫面 141841） |
| OD3 | 8 | U15–U16 | What do plants give us? | Why do we need plants? | ❌ 已更正 | 目錄頁（141841）＋開頭頁 p.147 |
| OD3 | 9 | U17–U18 | Why do we explore? | Why do we explore? | ✅ | 目錄頁（螢幕擷取畫面 141841） |
| OD4 | 1 | U1–U2 | Where are we in the universe? | Where are we in the universe? | ✅ | 目錄 p.3 |
| OD4 | 2 | U3–U4 | How do we know what happened long ago? | How do we know what happened long ago? | ✅ | 目錄 p.3 |
| OD4 | 3 | U5–U6 | Where does our food come from? | Where does our food come from? | ✅ | 目錄 p.3 |
| OD4 | 4 | U7–U8 | Why do we make art? | Why do we make art? | ✅ | 目錄 p.3 |
| OD4 | 5 | U9–U10 | What is a city? | What is a city? | ✅ | 目錄 p.4 |
| OD4 | 6 | U11–U12 | How do our bodies work? | How do our bodies work? | ✅ | 目錄 p.4 |
| OD4 | 7 | U13–U14 | What is the mass media? | What is the mass media? | ✅ | 目錄 p.4 |
| OD4 | 8 | U15–U16 | What can we learn from nature's power? | What can we learn from nature's power? | ✅ | 目錄 p.4 |
| OD4 | 9 | U17–U18 | Why are biomes important? | Why are biomes important? | ✅ | 目錄 p.4 |
| OD5 | 1 | U1–U2 | Why do we protect animals? | Why do we protect animals? | ✅ | 目錄 p.2 |
| OD5 | 2 | U3–U4 | What are teeth for? | What are teeth for? | ✅ | 目錄 p.2 |
| OD5 | 3 | U5–U6 | Why are wheels important? | Why are wheels important? | ✅ | 目錄 p.2 |
| OD5 | 4 | U7–U8 | How do animals communicate? | How do animals communicate? | ✅ | 目錄 p.2 |
| OD5 | 5 | U9–U10 | What can we learn from ancient civilizations? | What do different cultures give to the world? | ❌ 已更正 | 開頭頁 p.89 |
| OD5 | 6 | U11–U12 | Why are mountains important? | Why are mountains important? | ✅ | 開頭頁 p.109 |
| OD5 | 7 | U13–U14 | Why do we use money? | Why do we use money? | ✅ | 開頭頁 p.131 |
| OD5 | 8 | U15–U16 | How do we express ourselves? | How do we express ourselves? | ✅ | 開頭頁 p.151 |
| OD5 | 9 | U17–U18 | Why do we make buildings? | Why do we make buildings? | ✅ | 開頭頁 p.171 |

## 更正的三處

| 級數 | 單元 | 原本 | 改成（課本原句） | 確認頁 |
| --- | --- | --- | --- | --- |
| OD2 | U7 Subtraction、U8 Bandar, the Greedy Monkey | How do we use numbers? | When do we use subtraction? | 目錄 p.2、開頭頁 p.67 |
| OD3 | U15 The Life of a Sunflower、U16 The Garden of Happiness | What do plants give us? | Why do we need plants? | 目錄頁、開頭頁 p.147 |
| OD5 | U9 Journey Back in Time、U10 Choco Choco Boom Boom! | What can we learn from ancient civilizations? | What do different cultures give to the world? | 開頭頁 p.89（緊接 Unit 9 p.90；Unit 10 p.98） |
