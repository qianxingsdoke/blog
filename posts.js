const topics = {
  "rfsoc": {
    "name": [
      "RFSoC 学习",
      "RFSoC Notes"
    ],
    "short": [
      "RFSoC",
      "RFSoC"
    ],
    "image": "wave"
  },
  "ic": {
    "name": [
      "数字 IC 验证",
      "Digital IC Verification"
    ],
    "short": [
      "数字 IC",
      "Digital IC"
    ],
    "image": "chip"
  },
  "ai": {
    "name": [
      "AI 时代设想",
      "AI Futures"
    ],
    "short": [
      "AI 设想",
      "AI Futures"
    ],
    "image": "ai"
  }
};

const posts = [
  {
    "id": "rfsoc-sampling",
    "topic": "rfsoc",
    "date": "2026-12-16",
    "title": [
      "从采样率到时钟，算清 RFSoC 的数据吞吐量",
      "From sample rate to clock frequency on RFSoC"
    ],
    "summary": [
      "每秒采集 40 亿个样本，为什么 250 MHz 的接口时钟也能接得住？",
      "How can a 250 MHz interface keep up with four billion samples a second?"
    ],
    "body": [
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
    "source": [
      "AMD PG269 · RF-ADC Interface Data and Clock Rates",
      "https://docs.amd.com/r/en-US/pg269-rf-data-converter/RF-ADC-Interface-Data-and-Clock-Rates"
    ]
  },
  {
    "id": "ready-valid",
    "topic": "ic",
    "date": "2026-12-09",
    "title": [
      "看懂一次 AXI 握手，从三拍波形开始",
      "Reading an AXI handshake in three cycles"
    ],
    "summary": [
      "当 READY 拉低时，怎样判断一笔数据有没有被重复接收？",
      "When READY drops, how can you tell if a transfer was counted twice?"
    ],
    "body": [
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
    "source": [
      "Arm · AMBA AXI and ACE Protocol Specification, A3.2",
      "https://developer.arm.com/documentation/ihi0022/h"
    ]
  },
  {
    "id": "ai-lab-notebook",
    "topic": "ai",
    "date": "2026-12-02",
    "title": [
      "如果 AI 能读懂一本实验笔记",
      "What if AI could read a lab notebook?"
    ],
    "summary": [
      "想象一个能追问实验条件、记得失败原因的工程助手。",
      "Imagining an assistant that asks about test conditions and remembers what failed."
    ],
    "body": [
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
  },
  {
    "id": "rfsoc-01",
    "topic": "rfsoc",
    "date": "2026-12-21",
    "title": [
      "LMK04828B",
      "LMK04828B"
    ],
    "summary": [
      "分析LMK04828B结构，对其功能进行分析，进一步对TICS Pro进行配置",
      "分析LMK04828B结构，对其功能进行分析，进一步对TICS Pro进行配置"
    ],
    "body": [
      [
        "**lmk04828**\n该时钟芯片性能优异，通常是作为高速设计中的参考时钟源，并且具有能够产生同步信号的功能，因而常常能够在rfsoc板材上出现。\n\n\n![图片说明](assets/uploads/4a7b6f14825223c9f0b4b4fc2960e8fcfe3ec5adc04bee8983969e59f75ef33d.png)\n\n该芯片有四个时钟输入接口，前三个通常是板载本振或者是外部输入，第四个（OSIN/VCXO）输入接口必须为板载压控振荡时钟源。\n输出接口七个。（输入输出都是差分信号形式）\n\n四个时钟输入接口虽然都是向 LMK04828 输入时钟，但在芯片内部承担的功能并不相同。\n\n最核心的区别是：CLKIN0、CLKIN1 是参考基准时钟输入，而 OSCIN 是外部振荡器时钟输入。在典型双 PLL 模式下，它同时承担 PLL1 的反馈和 PLL2 的参考输入。\n\n## 系统组成\n整个系统实际上就是二级锁相环，在硬件层面，分为PLL1,PLL2,OUTPUT。\n锁相环是一种利用相位同步产生的电压，去调谐压控振荡器以产生目标频率的负反馈控制系统，是能使受控振荡器的频率和相位均与输入信号保持确定关系的闭环电子电路。所以，锁相环的输入信号一般有两个，一是参考时钟信号，二是压控振荡器产生的时间信号，这两个信号再通过鉴相器来不断调节压控振荡器的输出。\nlmk04828中的PLL1锁相环中参考信号和压控振荡器均来自外部，也就是图中的clk0/1,clkin2(OScount)。PLL2这个锁相环是使用芯片内置的VCO，而它的参考时钟基准信号是从PLL1进行输出的。\n\n总结一下这两个 PLL 的本质区别：\nPLL1 解决的是时钟质量和参考基准的问题，PLL2 解决的是时钟频率合成的问题，最后由时钟分配网络解决不同硬件模块需要不同频率的问题。\n\n## 参数与理论\n| 英文名称 | 中文名称 | 功能 |\n|---|---|---|\n| R Divider | 参考分频器 | 对输入参考时钟分频 |\n| N Divider | 反馈分频器 | 对振荡器反馈时钟分频 |\n| PFD | 鉴频鉴相器 | 比较两个时钟的频率和相位 |\n| Charge Pump（CP） | 电荷泵 | 将相位误差转换为充放电电流 |\n| Loop Filter（LF） | 环路滤波器 | 将电流转换为平滑的控制电压 |\n| VCO | 压控振荡器 | 根据控制电压改变振荡频率 |\n| VCXO | 压控晶体振荡器 | 利用晶体产生稳定时钟，并支持小范围频率调整 |\n\n鉴相器工作示意图\n\n```text\nREF : ____/----\\____/----\\____\nFB  : ______/----\\____/----\\__\nUP  : ____/--\\______/--\\______\nDOWN: ________________________\n```\n\n反馈时钟的上升沿比参考时钟晚到达，PFD 就会产生 UP 信号。\n反过来，如果反馈时钟提前到达，PFD 就会产生 DOWN 信号。\n\n| 状态 | PFD输出 | 电荷泵行为 | 振荡器变化 |\n|---|---|---|---|\n| 反馈时钟落后 | UP | 充电 | 频率升高 |\n| 反馈时钟超前 | DOWN | 放电 | 频率降低 |\n| 达到锁定状态 | 基本平衡 | 平均净电流接近零 | 频率保持稳定 |\n\nPFD 不仅能够检测相位差，也能够检测频率差，因此叫作鉴频鉴相器。\n在这里并不会将这参考基准时钟直接与压控振荡器产生的时钟进行比较，通常要通过倍频分频操作，从而使得分频值相同，再进行鉴相器鉴别，当查找到不同，再将鉴相器产生的UP或DOWN传递给charge pump。\n锁相环正常锁定时，必须满足：\n\n$\\boxed{\\frac{f_{\\mathrm{REF}}}{R}=\\frac{f_{\\mathrm{VCXO}}}{N}}$\n\n电荷泵与环路滤波器\n图中的 Charge Pump Gain 设置为1550 μA。\n它表示电荷泵的标称充放电电流大小，而不是输出时钟的电流。\n\n时钟相位误差  \n        ↓  \nPFD产生UP/DOWN脉冲  \n       ↓  \n电荷泵输出充放电电流  \n       ↓  \n环路滤波器产生控制电压  \n       ↓  \nVCXO调整振荡频率  \n       ↓  \nOSCIN反馈给PLL1\n\n整个锁相环的工作原理如上。\n\n\n\n## PLL1的作用\nPLL1 通常采用较窄的环路带宽，而外部 VCXO 具有较好的短期频率稳定性和相位噪声性能。\n因而PLL1的主要作用就是净化时钟。\n\n## PLL2\nPLL2就负责将参考时钟合成为GHz级别的信号。\n\n## 两个锁相环的区别\n| 参数 | PLL1 | PLL2 |\n|---|---:|---:|\n| 图中鉴相频率 | 16 kHz | 38.4 MHz |\n| 主要任务 | 时钟净化 | 频率合成 |\n| 振荡器 | 晶体振荡器 | 高频压控振荡器 |\n| 调谐范围 | 较小 | 较大 |\n| 典型环路带宽 | 较窄 | 较宽 |\n| 主要设计目标 | 抑制参考时钟部分噪声 | 获得低噪声高频时钟 |"
      ],
      [
        "**lmk04828**\n该时钟芯片性能优异，通常是作为高速设计中的参考时钟源，并且具有能够产生同步信号的功能，因而常常能够在rfsoc板材上出现。\n\n\n![图片说明](assets/uploads/4a7b6f14825223c9f0b4b4fc2960e8fcfe3ec5adc04bee8983969e59f75ef33d.png)\n\n该芯片有四个时钟输入接口，前三个通常是板载本振或者是外部输入，第四个（OSIN/VCXO）输入接口必须为板载压控振荡时钟源。\n输出接口七个。（输入输出都是差分信号形式）\n\n四个时钟输入接口虽然都是向 LMK04828 输入时钟，但在芯片内部承担的功能并不相同。\n\n最核心的区别是：CLKIN0、CLKIN1 是参考基准时钟输入，而 OSCIN 是外部振荡器时钟输入。在典型双 PLL 模式下，它同时承担 PLL1 的反馈和 PLL2 的参考输入。\n\n## 系统组成\n整个系统实际上就是二级锁相环，在硬件层面，分为PLL1,PLL2,OUTPUT。\n锁相环是一种利用相位同步产生的电压，去调谐压控振荡器以产生目标频率的负反馈控制系统，是能使受控振荡器的频率和相位均与输入信号保持确定关系的闭环电子电路。所以，锁相环的输入信号一般有两个，一是参考时钟信号，二是压控振荡器产生的时间信号，这两个信号再通过鉴相器来不断调节压控振荡器的输出。\nlmk04828中的PLL1锁相环中参考信号和压控振荡器均来自外部，也就是图中的clk0/1,clkin2(OScount)。PLL2这个锁相环是使用芯片内置的VCO，而它的参考时钟基准信号是从PLL1进行输出的。\n\n总结一下这两个 PLL 的本质区别：\nPLL1 解决的是时钟质量和参考基准的问题，PLL2 解决的是时钟频率合成的问题，最后由时钟分配网络解决不同硬件模块需要不同频率的问题。\n\n## 参数与理论\n| 英文名称 | 中文名称 | 功能 |\n|---|---|---|\n| R Divider | 参考分频器 | 对输入参考时钟分频 |\n| N Divider | 反馈分频器 | 对振荡器反馈时钟分频 |\n| PFD | 鉴频鉴相器 | 比较两个时钟的频率和相位 |\n| Charge Pump（CP） | 电荷泵 | 将相位误差转换为充放电电流 |\n| Loop Filter（LF） | 环路滤波器 | 将电流转换为平滑的控制电压 |\n| VCO | 压控振荡器 | 根据控制电压改变振荡频率 |\n| VCXO | 压控晶体振荡器 | 利用晶体产生稳定时钟，并支持小范围频率调整 |\n\n鉴相器工作示意图\n\n```text\nREF : ____/----\\____/----\\____\nFB  : ______/----\\____/----\\__\nUP  : ____/--\\______/--\\______\nDOWN: ________________________\n```\n\n反馈时钟的上升沿比参考时钟晚到达，PFD 就会产生 UP 信号。\n反过来，如果反馈时钟提前到达，PFD 就会产生 DOWN 信号。\n\n| 状态 | PFD输出 | 电荷泵行为 | 振荡器变化 |\n|---|---|---|---|\n| 反馈时钟落后 | UP | 充电 | 频率升高 |\n| 反馈时钟超前 | DOWN | 放电 | 频率降低 |\n| 达到锁定状态 | 基本平衡 | 平均净电流接近零 | 频率保持稳定 |\n\nPFD 不仅能够检测相位差，也能够检测频率差，因此叫作鉴频鉴相器。\n在这里并不会将这参考基准时钟直接与压控振荡器产生的时钟进行比较，通常要通过倍频分频操作，从而使得分频值相同，再进行鉴相器鉴别，当查找到不同，再将鉴相器产生的UP或DOWN传递给charge pump。\n锁相环正常锁定时，必须满足：\n\n$\\boxed{\\frac{f_{\\mathrm{REF}}}{R}=\\frac{f_{\\mathrm{VCXO}}}{N}}$\n\n电荷泵与环路滤波器\n图中的 Charge Pump Gain 设置为1550 μA。\n它表示电荷泵的标称充放电电流大小，而不是输出时钟的电流。\n\n时钟相位误差  \n        ↓  \nPFD产生UP/DOWN脉冲  \n       ↓  \n电荷泵输出充放电电流  \n       ↓  \n环路滤波器产生控制电压  \n       ↓  \nVCXO调整振荡频率  \n       ↓  \nOSCIN反馈给PLL1\n\n整个锁相环的工作原理如上。\n\n\n\n## PLL1的作用\nPLL1 通常采用较窄的环路带宽，而外部 VCXO 具有较好的短期频率稳定性和相位噪声性能。\n因而PLL1的主要作用就是净化时钟。\n\n## PLL2\nPLL2就负责将参考时钟合成为GHz级别的信号。\n\n## 两个锁相环的区别\n| 参数 | PLL1 | PLL2 |\n|---|---:|---:|\n| 图中鉴相频率 | 16 kHz | 38.4 MHz |\n| 主要任务 | 时钟净化 | 频率合成 |\n| 振荡器 | 晶体振荡器 | 高频压控振荡器 |\n| 调谐范围 | 较小 | 较大 |\n| 典型环路带宽 | 较窄 | 较宽 |\n| 主要设计目标 | 抑制参考时钟部分噪声 | 获得低噪声高频时钟 |"
      ]
    ],
    "source": [
      "lmk04828",
      "https://www.ti.com/jp/lit/ds/symlink/lmk04828-ep.pdf?ts=1794172527281&utm_source=chatgpt.com#page=34"
    ]
  }
];
