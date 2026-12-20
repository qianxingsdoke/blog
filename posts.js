// 每个双语字段按「中文、英文」排列。文章按日期自动倒序显示。
const topics = {
  rfsoc: { name: ["RFSoC 学习", "RFSoC Notes"], short: ["RFSoC", "RFSoC"], image: "wave" },
  ic: { name: ["数字 IC 验证", "Digital IC Verification"], short: ["数字 IC", "Digital IC"], image: "chip" },
  ai: { name: ["AI 时代设想", "AI Futures"], short: ["AI 设想", "AI Futures"], image: "ai" }
};

// 示例文章。正文中以 "## " 开头的段落是小标题，以四个空格开头的是代码或公式。
const posts = [
  {
    id: "rfsoc-sampling",
    topic: "rfsoc",
    date: "2026-12-16",
    title: ["从采样率到时钟，算清 RFSoC 的数据吞吐量", "From sample rate to clock frequency on RFSoC"],
    summary: ["每秒采集 40 亿个样本，为什么 250 MHz 的接口时钟也能接得住？", "How can a 250 MHz interface keep up with four billion samples a second?"],
    body: [
      [
        "把采样率和接口时钟并排写在纸上，很容易觉得两者差了十几倍。要把这笔账算清楚，先在两者之间补上两个数，抽取倍数和每个时钟周期传输的样本数。",
        "## 沿着一路实数信号往下算",
        "假设单通道 RF-ADC 以 4 GS/s 采样，经过 4 倍抽取后，送往可编程逻辑（PL）的速率是每秒 10 亿个实数样本。如果 AXI4-Stream 接口每拍并行送出 4 个这样的样本，所需的接口时钟就是 250 MHz。",
        "    4 GS/s ÷ 4 = 1 GS/s\n    1 GS/s ÷ 4 = 250 MHz",
        "第一行的 4 表示抽取倍数，它决定每秒留下多少个样本。第二行的 4 表示并行度，它决定每拍运走多少个样本。两者恰好相同，作用却很容易混淆。",
        "## 反向检查",
        "再从接口端往回推一次。假设每个样本占 16 位，那么每拍送出 64 位，乘以每秒 2.5 亿拍，得到 16 Gbit/s。这个值应当与抽取后的样本速率乘以位宽一致。",
        "这里用的是单路实数输出的算例。换成 I/Q 输出时，先确认两个分量如何分配到数据流，再对照 IP 配置页中的接口速率和每拍字数复算。"
      ],
      [
        "A sample rate and an interface clock can differ by an order of magnitude. Two numbers connect them — the decimation factor and the number of samples carried in each clock cycle.",
        "## Follow one real-valued channel",
        "Imagine an RF-ADC sampling at 4 GS/s. Decimation by four leaves one billion real samples per second for the programmable logic (PL). If AXI4-Stream carries four samples per cycle, the interface clock runs at 250 MHz.",
        "    4 GS/s ÷ 4 = 1 GS/s\n    1 GS/s ÷ 4 = 250 MHz",
        "The first four describes how many samples remain after decimation. The second describes how many travel in parallel. Changing one affects the signal rate, while changing the other affects how the stream is packed.",
        "## Check in reverse",
        "With 16 bits per sample, the interface carries 64 bits on each of 250 million cycles per second. That gives 16 Gbit/s, matching the decimated sample rate times the bit width.",
        "This example assumes a single real output. For I/Q output, first check how the two components map to streams. Then compare your calculation against the interface rate and words per cycle in the IP configuration."
      ]
    ],
    source: ["AMD PG269 · RF-ADC Interface Data and Clock Rates", "https://docs.amd.com/r/en-US/pg269-rf-data-converter/RF-ADC-Interface-Data-and-Clock-Rates"]
  },
  {
    id: "ready-valid",
    topic: "ic",
    date: "2026-12-09",
    title: ["看懂一次 AXI 握手，从三拍波形开始", "Reading an AXI handshake in three cycles"],
    summary: ["当 READY 拉低时，怎样判断一笔数据有没有被重复接收？", "When READY drops, how can you tell if a transfer was counted twice?"],
    body: [
      [
        "假设仿真里连续三拍都能看到同一个数据 A。发送端交付了几次？只看数据总线无法作答，还要把 VALID 和 READY 放进同一个波形窗口。",
        "## 只在时钟上升沿计数",
        "    Cycle     1     2     3\n    VALID     1     1     1\n    READY     0     0     1\n    DATA      A     A     A",
        "前两拍，发送端已经给出了有效数据，接收端还没准备好。到第三拍上升沿，VALID 和 READY 同时为高，A 才完成一次传输。监视器如果只判断 VALID，就会把一笔传输记成三笔。",
        "## 让测试主动制造等待",
        "可以先让接收端连续两拍拉低 READY，再恢复为高。除了检查记分板里只收到一笔 A，还应检查等待期间 VALID 是否持续有效，数据和相关控制信号是否一直保持到握手完成。",
        "再把条件反过来。让 READY 和 VALID 连续三拍都为高，即使数据仍然是三个相同的 A，也应该记录三次传输。这组对照能发现按数据变化去重的监视器。"
      ],
      [
        "The same value A appears on a bus for three consecutive cycles. How many transfers took place? Add VALID and READY to the waveform before you count.",
        "## Count at the rising edge",
        "    Cycle     1     2     3\n    VALID     1     1     1\n    READY     0     0     1\n    DATA      A     A     A",
        "In the first two cycles the source presents valid data while the receiver waits. Both signals are high at the third rising edge, so A transfers once. A monitor that checks only VALID will record three transactions.",
        "## Deliberately introduce a stall",
        "Drive READY low for two cycles before raising it. Check that the scoreboard receives A once. Also check that VALID stays asserted and that data and associated control signals stay stable through the handshake.",
        "Now hold both READY and VALID high for three cycles. Even if A repeats, the monitor should count three transfers. This second case catches monitors that accidentally discard repeated values."
      ]
    ],
    source: ["Arm · AMBA AXI and ACE Protocol Specification, A3.2", "https://developer.arm.com/documentation/ihi0022/h"]
  },
  {
    id: "ai-lab-notebook",
    topic: "ai",
    date: "2026-12-02",
    title: ["如果 AI 能读懂一本实验笔记", "What if AI could read a lab notebook?"],
    summary: ["想象一个能追问实验条件、记得失败原因的工程助手。", "Imagining an assistant that asks about test conditions and remembers what failed."],
    body: [
      [
        "假设三个月前，某次实验里一个偶尔出现的尖峰突然消失了。笔记上只有一行字，「改了时钟，恢复正常」。今天它又出现了。你最想问当时的自己什么？",
        "## 给下一次复现留一条路",
        "我希望未来的实验助手能在保存笔记时多问一句，改动的是时钟频率、时钟源，还是约束文件？如果我换过线缆，它也能提醒我把这件小事记下来。",
        "一份记录里，原始波形、工程版本和配置差异可以彼此关联。下次碰到同样的现象，助手能找出两份条件最接近的记录，把不同的那几项并排列出来。",
        "## 留住没能解释的部分",
        "假如换时钟和换线缆发生在同一次实验里，最值得保留的结论可能只有一句，「尖峰消失了，原因还没分清」。把它写进笔记，下一次实验就有了起点。",
        "如果由我来选一个功能，我会让 AI 从这些尚无定论的记录里，挑出一个只需要改变单个变量就能检验的问题。"
      ],
      [
        "Three months ago, an intermittent spike disappeared. The notebook says only, “Changed the clock. Looks fine.” Today the spike is back. What would you ask your past self?",
        "## Leave a path back to the experiment",
        "I would like a lab assistant to ask one extra question when I save a note. Did I change the clock frequency, the source, or a constraint file? If I also swapped a cable, it could remind me to record that small detail.",
        "Imagine linking the raw trace, project revision and configuration changes in one entry. When the symptom returns, the assistant could retrieve the two closest experiments and show their differences side by side.",
        "## Keep the open question",
        "If both the clock and the cable changed in the same run, the most useful conclusion may be simply that the spike disappeared and the cause remains unclear. That gives the next experiment a starting point.",
        "If I could choose one feature, I would ask AI to find a question in those unresolved notes that I could test by changing a single variable."
      ]
    ]
  }
];
