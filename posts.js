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
  },
  {
    "id": "rfsoc-02",
    "topic": "rfsoc",
    "date": "2026-12-22",
    "title": [
      "LMK04828B (2)",
      "LMK04828B (2)"
    ],
    "summary": [
      "这一节实现具体的数据计算和填写，学会选择哪些模式，输出端怎么配置",
      "这一节实现具体的数据计算和填写，学会选择哪些模式，输出端怎么配置"
    ],
    "body": [
      [
        "# 用 TICS Pro 配置 LMK04828B 双环时钟，从 10 MHz 参考到 307.2 MHz 输出\n\n在 TICS Pro 里把 PLL2 算到 3072 MHz，频率框却变红了。换对 VCO 后，输出页已经显示 307.2 MHz，为什么端口还可能没有波形？这两个现象分别对应两项独立的设置，**VCO 要覆盖目标频率，输出组也要上电**。\n\n本文以一块带 10 MHz 温补晶振（TCXO）和 19.2 MHz 压控晶振（VCXO）的板卡为例，按 TICS Pro 的界面顺序配置普通双环模式。处理系统（PS）通过 GPIO 选择参考源。文中的频率均为设计值，最后给出上板验证方法。\n\n## 先看整条时钟路径\n\n| 环节 | 本例设置 | 预期结果 |\n| --- | --- | --- |\n| PLL1 参考端 | CLKin1 接 10 MHz，R1 = 50 | 200 kHz |\n| PLL1 反馈端 | OSCin 接 19.2 MHz，N1 = 96 | 200 kHz |\n| PLL2 参考端 | OSCin 二倍频，R2 = 1 | 38.4 MHz |\n| PLL2 反馈端 | VCO1 经 P = 4、N2 = 20 两级分频 | 38.4 MHz |\n| 设备时钟输出 | VCO1 工作在 3072 MHz，输出分频为 10 | **307.2 MHz** |\n\n读锁相环框图时，先找到鉴相器，再沿两条输入线往回看。锁定时，两端频率相等。PLL1 调节板上的 VCXO，PLL2 调节芯片内部的 VCO。19.2 MHz 信号在这里承担两个角色，既返回 PLL1 参与鉴相，又作为 PLL2 的参考。\n\n## 1. 在 CLKin and PLLs 页核对输入\n\n在 [TI TICS Pro](https://www.ti.com/tool/TICSPRO-SW) 中选择 `LMK04828B`，打开 `CLKin and PLLs`。先按原理图上的网络名和引脚号认清各路信号。\n\n\n\n![图片说明](assets/uploads/a90a21805ce839fa050a98484e59fb7a741dff0bc9bbfb14aaee1a92740e0d35.png)\n\n\n\n![图片说明](assets/uploads/62e649dbc305d77b1972b92bdccdd0ea5029add69c4671f67d2b18c3acd45ea3.png)\n\n\n\n![图片说明](assets/uploads/2924ae87f0d3c386ef4898a08a3bb59f79f32941e80194858bbe83460f40ebd4.png)\n\n\n\n\n| 界面字段 | 芯片引脚 | 板上连接 | 本例设置 |\n| --- | --- | --- | --- |\n| `CLKin0` | 37、38 | J35 外部 SMA | 无外部输入，频率框可填 0，取消勾选 `CLKin0_EN` |\n| `CLKin1` | 34、35 | U48 板载 TCXO | 填 10 MHz，勾选 `CLKin1_EN`，路径选 `PLL1` |\n| `CLKin2/OSCout` | 40、41 | GNSS_10M 备用参考 | 使用时填 10 MHz，关闭 OSCout 输出驱动 |\n| `OSCin` | 43、44 | U47 板载 VCXO | 填 19.2 MHz，`OSCin_PD` 不勾选 |\n\n **19.2 MHz 应填在 OSCin**。U47 的输出沿 `VCXO_IN_P/N` 接到 43、44 脚，控制电压则由 `CPout1` 经环路滤波器送回 U47。界面右侧的 `External VCXO` 也应显示 19.2 MHz。\n\n本板的 CLKin1 采用单端交流耦合，负端经电容接地，`CLKin1_TYPE` 选 `Bipolar`。即使振荡器标注 CMOS 输出，接收端模式也要结合耦合方式和实际输入摆幅确定。\n\n**CLKin2 和 OSCout 共用引脚。** 本板保留 GNSS 输入时，将 `OSCout clock format` 设为 `Powerdown`，避免这对引脚同时向外驱动时钟。此处关闭的是 OSCout 输出驱动，19.2 MHz 的 OSCin 输入仍需开启。参见 [TI 数据手册 §9.7.3.1](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=68)。\n\n\n\n## 2. 让 PS 选择 PLL1 参考源\n\n在右上角 `PLL1 Reference Input Select` 中，将 `CLKin_SEL_MODE` 设为 `Pin Select Mode`，两个选择脚均配置为输入，保持选择极性不反转。此时按 **SEL1 在前、SEL0 在后** 读取下表。\n\n| CLKin_SEL1 | CLKin_SEL0 | PLL1 的参考源 |\n| --- | --- | --- |\n| 0 | 0 | CLKin0，外部 SMA |\n| **0** | **1** | **CLKin1，板载 10 MHz TCXO** |\n| 1 | 0 | CLKin2，备用 GNSS 输入 |\n| 1 | 1 | Holdover，保持模式 |\n\n因此 PS 应驱动 `LMK_REF_SEL1 = 0`、`LMK_REF_SEL0 = 1`。如果两个脚实际都为低电平，芯片会选中本例未接信号的 CLKin0。\n\n三个输入各有自己的 R 分频器，分频后由选择器挑出一路送入 PLL1。**同一时刻只有一路参考参与鉴相。** 在引脚选择模式下，`CLKinX_EN` 不能阻止引脚选中某一路，将频率框填成 0 也不能代替 GPIO 选源。详见 [TI 数据手册表 4](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=46)。\n\n## 3. 配置 PLL1，让两端都得到 200 kHz\n\n选中 CLKin1 后，只需计算它对应的 R 分频值和 PLL1 的 N 分频值。选取 200 kHz 作为本例的鉴相频率，便可反推出两个整数。\n\n```text\n参考端   10.0 MHz ÷ 50 = 0.2 MHz\n反馈端   19.2 MHz ÷ 96 = 0.2 MHz\n```\n\n| TICS Pro 字段 | 设置 |\n| --- | --- |\n| `PLL1 R Dividers` 中间一行（CLKin1） | 50 |\n| `PLL1 R Dividers` 最下一行（CLKin2） | 备用输入也是 10 MHz 时可设 50 |\n| `PLL1 NCLK MUX` | `OSCin` |\n| PLL1 的 `N Divider` | 96 |\n| `PLL1_PD` | 不勾选 |\n| `Charge Pump State` | `Active` |\n| `Phase Detector Freq (MHz)` | 应显示 0.2 |\n\n50 和 96 是一组可行的分频值。实际环路带宽和稳定性还取决于 VCXO 的调谐灵敏度、电荷泵电流及环路滤波器。若控制电压升高时 VCXO 频率也升高，且使用本例的无源滤波器，PLL1 极性选 `Positive`。换用其他振荡器时先核对其调谐曲线。\n\n\n\n![图片说明](assets/uploads/53fd33f44cb82b37b5958d1b3116b0173d428889f24227dceb53a7c881244c01.png)\n\n\n\n## 4. 配置 PLL2，得到 3072 MHz\n\n### 先选能覆盖目标频率的 VCO\n\n同样是 307.2 MHz 输出，可以从两个不同的内部频率获得。下表均使用 19.2 MHz 输入、二倍频、R = 1、P = 4。\n\n| 方案 | VCO 工作范围 | PLL2 N | 内部频率 | 输出分频 | 输出频率 |\n| --- | --- | --- | --- | --- | --- |\n| VCO0 | 2370～2630 MHz | 16 | 2457.6 MHz | 8 | 307.2 MHz |\n| **VCO1** | **2920～3080 MHz** | **20** | **3072 MHz** | **10** | **307.2 MHz** |\n\n本例选第二行。若先把 N 从 16 改到 20，界面能算出 3072 MHz，但原先的 VCO0 无法覆盖这个频率。此时在右下角把 `VCO_MUX` 改成 **VCO1**。两款内部振荡器的范围见 [TI 数据手册首页](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=1)。\n\n若还要给其他器件供时钟，应逐路检查输出分频是否可实现。例如 3072 MHz 可用 4 分频得到 768 MHz，2457.6 MHz 可用 2 分频得到 1228.8 MHz。\n\n### 分清界面上的三个 N 相关字段\n\n| 字段 | 本例设置 | 在环路中的作用 |\n| --- | --- | --- |\n| `N Prescaler` | 4 | 先把 3072 MHz 预分频到 768 MHz |\n| `N Divider` | 20 | 再把 768 MHz 分频到 38.4 MHz，送回鉴相器 |\n| `N Cal Divider` | 本模式无需按目标倍频比调整 | 供级联零延迟模式进行 VCO 校准，普通双环的倍频计算不包含这一项 |\n\n设置 `Doubler = 2x`、`R Divider = 1`、`PLL2 NCLK MUX = PLL2_P`。从鉴相器的两侧分别计算一次，就能检查分频是否填对。\n\n```text\n参考端   19.2 MHz × 2 ÷ 1    = 38.4 MHz\n反馈端   3072 MHz ÷ 4 ÷ 20   = 38.4 MHz\n\n反推 VCO 频率\n19.2 MHz × 2 ÷ 1 × 4 × 20 = 3072 MHz\n```\n\n总倍频系数为 160，其中参考倍频器贡献了 2 倍，所以主 N 分频器只需填 **20**。关于校准分频器的适用条件，见 [TI 数据手册 §9.7.8.3](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=92)。\n\n最后确认 `PLL2_PD`、`VCO_PD`、`VCO_LDO_PD` 均未勾选，PLL2 电荷泵为 `Active`，内部 VCO 的极性选 `Negative`。普通双环采用上述两条内部反馈路径，可取消勾选 `FB_MUX_EN`。参考 [TI 普通双环配置表 5](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=50)。\n\n## 5. 在 Clock Outputs 页配置 307.2 MHz\n\nLMK04828B 将 14 路输出分为 7 组。以 CLKout2/3 为例，偶数端为 DCLKout2，奇数端为 SDCLKout3。两路都输出设备时钟时，共用本组分频器。\n\n\n\n![图片说明](assets/uploads/40458341608c580e0ff2decfd07ece572d9e2a2bd4a9e8eabd08c7e632574b38.png)\n\n\n\n| 字段 | 输出普通 307.2 MHz 设备时钟时的设置 |\n| --- | --- |\n| `CLKout2_3_PD` | 只要有一路要用，就取消勾选 |\n| `Divider` | 10，即 3072 MHz ÷ 10 = 307.2 MHz |\n| `DCLKout2_MUX` | `Divider only` |\n| `SDCLKout3_MUX` | 奇数端也要输出 307.2 MHz 时选 `Device Clock` |\n| `Half Step`、输出极性反转 | 不需要额外相移或反相时不勾选 |\n| 输出电平格式 | 分别按接收端输入标准、耦合及端接电路选择 |\n\n若奇数端用于 SYSREF，应在对应复用器选择 `SYSREF` 并单独配置同步参数。这里的 10 分频针对设备时钟。\n\n### 不用的端口如何关断\n\n`PD` 表示 Powerdown。勾选组级 `CLKout2_3_PD` 会关闭整个输出组，即使频率框仍显示 307.2 MHz，两路也都不会输出时钟。\n\n| 使用情况 | CLKout2_3_PD | DCLKout2 格式 | SDCLKout3 格式 | SDCLKout3_PD |\n| --- | --- | --- | --- | --- |\n| 两路均不用 | 勾选 | 可保留 | 可保留 | 可保留 |\n| 只用 DCLKout2 | 不勾选 | 所需电平 | Powerdown | 勾选 |\n| 只用 SDCLKout3 | 不勾选 | Powerdown | 所需电平 | 不勾选 |\n| 两路都用 | 不勾选 | 所需电平 | 所需电平 | 不勾选 |\n\n如果只用奇数端输出设备时钟，保留本组分频器，只关闭偶数端的输出驱动。整组都不用时，确认没有内部反馈依赖后再关断。相关寄存器见 [TI 数据手册 §9.7.2.6～7](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=66)。\n\n## 6. 上板验证与排错\n\n1. **确认参考源。** 检查 CLKin1 上的 10 MHz 和 OSCin 上的 19.2 MHz，再核对 PS 实际驱动的 SEL1、SEL0 电平为 0、1。\n2. **写入配置。** 使用支持的编程接口时可执行 `Write All Registers`。若由 PS 通过 SPI 初始化，按器件规定的编程顺序写入，并确认触发了 VCO 校准。\n3. **分别检查锁定状态。** 若 STATUS_LD1、STATUS_LD2 已配置为相应 PLL 的数字锁定检测输出，可读取这两个信号。先确认状态脚的功能映射，再解释指示灯状态。\n4. **测量目标端口。** 在正确端接条件下检查实际输出频率、幅度和波形。307.2 MHz 对应的周期约为 **3.255 ns**。\n\n| 现象 | 优先检查 |\n| --- | --- |\n| 3072 MHz 标红 | `VCO_MUX` 是否仍选 VCO0 |\n| PLL1 显示 0.2 MHz 却不锁定 | PS 实际选源、参考输入、VCXO 控制电压及调谐方向 |\n| PLL2 显示 38.4 MHz 却不锁定 | OSCin 输入、VCO 选择、校准是否执行及环路参数 |\n| 页面显示 307.2 MHz，端口没有波形 | 组级 PD、单路输出格式、奇数端 PD 和输出复用器 |\n| 切换到 GNSS 后无法锁定 | CLKin2 是否有有效参考、OSCout 是否已关断、对应 R 分频是否正确 |\n\n调试时建议分别记录三项结果。TICS Pro 的频率框用于核对分频计算，锁定检测用于判断环路状态，端口实测用于确认接收端能否拿到所需时钟。"
      ],
      [
        "# 用 TICS Pro 配置 LMK04828B 双环时钟，从 10 MHz 参考到 307.2 MHz 输出\n\n在 TICS Pro 里把 PLL2 算到 3072 MHz，频率框却变红了。换对 VCO 后，输出页已经显示 307.2 MHz，为什么端口还可能没有波形？这两个现象分别对应两项独立的设置，**VCO 要覆盖目标频率，输出组也要上电**。\n\n本文以一块带 10 MHz 温补晶振（TCXO）和 19.2 MHz 压控晶振（VCXO）的板卡为例，按 TICS Pro 的界面顺序配置普通双环模式。处理系统（PS）通过 GPIO 选择参考源。文中的频率均为设计值，最后给出上板验证方法。\n\n## 先看整条时钟路径\n\n| 环节 | 本例设置 | 预期结果 |\n| --- | --- | --- |\n| PLL1 参考端 | CLKin1 接 10 MHz，R1 = 50 | 200 kHz |\n| PLL1 反馈端 | OSCin 接 19.2 MHz，N1 = 96 | 200 kHz |\n| PLL2 参考端 | OSCin 二倍频，R2 = 1 | 38.4 MHz |\n| PLL2 反馈端 | VCO1 经 P = 4、N2 = 20 两级分频 | 38.4 MHz |\n| 设备时钟输出 | VCO1 工作在 3072 MHz，输出分频为 10 | **307.2 MHz** |\n\n读锁相环框图时，先找到鉴相器，再沿两条输入线往回看。锁定时，两端频率相等。PLL1 调节板上的 VCXO，PLL2 调节芯片内部的 VCO。19.2 MHz 信号在这里承担两个角色，既返回 PLL1 参与鉴相，又作为 PLL2 的参考。\n\n## 1. 在 CLKin and PLLs 页核对输入\n\n在 [TI TICS Pro](https://www.ti.com/tool/TICSPRO-SW) 中选择 `LMK04828B`，打开 `CLKin and PLLs`。先按原理图上的网络名和引脚号认清各路信号。\n\n\n\n![图片说明](assets/uploads/a90a21805ce839fa050a98484e59fb7a741dff0bc9bbfb14aaee1a92740e0d35.png)\n\n\n\n![图片说明](assets/uploads/62e649dbc305d77b1972b92bdccdd0ea5029add69c4671f67d2b18c3acd45ea3.png)\n\n\n\n![图片说明](assets/uploads/2924ae87f0d3c386ef4898a08a3bb59f79f32941e80194858bbe83460f40ebd4.png)\n\n\n\n\n| 界面字段 | 芯片引脚 | 板上连接 | 本例设置 |\n| --- | --- | --- | --- |\n| `CLKin0` | 37、38 | J35 外部 SMA | 无外部输入，频率框可填 0，取消勾选 `CLKin0_EN` |\n| `CLKin1` | 34、35 | U48 板载 TCXO | 填 10 MHz，勾选 `CLKin1_EN`，路径选 `PLL1` |\n| `CLKin2/OSCout` | 40、41 | GNSS_10M 备用参考 | 使用时填 10 MHz，关闭 OSCout 输出驱动 |\n| `OSCin` | 43、44 | U47 板载 VCXO | 填 19.2 MHz，`OSCin_PD` 不勾选 |\n\n **19.2 MHz 应填在 OSCin**。U47 的输出沿 `VCXO_IN_P/N` 接到 43、44 脚，控制电压则由 `CPout1` 经环路滤波器送回 U47。界面右侧的 `External VCXO` 也应显示 19.2 MHz。\n\n本板的 CLKin1 采用单端交流耦合，负端经电容接地，`CLKin1_TYPE` 选 `Bipolar`。即使振荡器标注 CMOS 输出，接收端模式也要结合耦合方式和实际输入摆幅确定。\n\n**CLKin2 和 OSCout 共用引脚。** 本板保留 GNSS 输入时，将 `OSCout clock format` 设为 `Powerdown`，避免这对引脚同时向外驱动时钟。此处关闭的是 OSCout 输出驱动，19.2 MHz 的 OSCin 输入仍需开启。参见 [TI 数据手册 §9.7.3.1](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=68)。\n\n\n\n## 2. 让 PS 选择 PLL1 参考源\n\n在右上角 `PLL1 Reference Input Select` 中，将 `CLKin_SEL_MODE` 设为 `Pin Select Mode`，两个选择脚均配置为输入，保持选择极性不反转。此时按 **SEL1 在前、SEL0 在后** 读取下表。\n\n| CLKin_SEL1 | CLKin_SEL0 | PLL1 的参考源 |\n| --- | --- | --- |\n| 0 | 0 | CLKin0，外部 SMA |\n| **0** | **1** | **CLKin1，板载 10 MHz TCXO** |\n| 1 | 0 | CLKin2，备用 GNSS 输入 |\n| 1 | 1 | Holdover，保持模式 |\n\n因此 PS 应驱动 `LMK_REF_SEL1 = 0`、`LMK_REF_SEL0 = 1`。如果两个脚实际都为低电平，芯片会选中本例未接信号的 CLKin0。\n\n三个输入各有自己的 R 分频器，分频后由选择器挑出一路送入 PLL1。**同一时刻只有一路参考参与鉴相。** 在引脚选择模式下，`CLKinX_EN` 不能阻止引脚选中某一路，将频率框填成 0 也不能代替 GPIO 选源。详见 [TI 数据手册表 4](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=46)。\n\n## 3. 配置 PLL1，让两端都得到 200 kHz\n\n选中 CLKin1 后，只需计算它对应的 R 分频值和 PLL1 的 N 分频值。选取 200 kHz 作为本例的鉴相频率，便可反推出两个整数。\n\n```text\n参考端   10.0 MHz ÷ 50 = 0.2 MHz\n反馈端   19.2 MHz ÷ 96 = 0.2 MHz\n```\n\n| TICS Pro 字段 | 设置 |\n| --- | --- |\n| `PLL1 R Dividers` 中间一行（CLKin1） | 50 |\n| `PLL1 R Dividers` 最下一行（CLKin2） | 备用输入也是 10 MHz 时可设 50 |\n| `PLL1 NCLK MUX` | `OSCin` |\n| PLL1 的 `N Divider` | 96 |\n| `PLL1_PD` | 不勾选 |\n| `Charge Pump State` | `Active` |\n| `Phase Detector Freq (MHz)` | 应显示 0.2 |\n\n50 和 96 是一组可行的分频值。实际环路带宽和稳定性还取决于 VCXO 的调谐灵敏度、电荷泵电流及环路滤波器。若控制电压升高时 VCXO 频率也升高，且使用本例的无源滤波器，PLL1 极性选 `Positive`。换用其他振荡器时先核对其调谐曲线。\n\n\n\n![图片说明](assets/uploads/53fd33f44cb82b37b5958d1b3116b0173d428889f24227dceb53a7c881244c01.png)\n\n\n\n## 4. 配置 PLL2，得到 3072 MHz\n\n### 先选能覆盖目标频率的 VCO\n\n同样是 307.2 MHz 输出，可以从两个不同的内部频率获得。下表均使用 19.2 MHz 输入、二倍频、R = 1、P = 4。\n\n| 方案 | VCO 工作范围 | PLL2 N | 内部频率 | 输出分频 | 输出频率 |\n| --- | --- | --- | --- | --- | --- |\n| VCO0 | 2370～2630 MHz | 16 | 2457.6 MHz | 8 | 307.2 MHz |\n| **VCO1** | **2920～3080 MHz** | **20** | **3072 MHz** | **10** | **307.2 MHz** |\n\n本例选第二行。若先把 N 从 16 改到 20，界面能算出 3072 MHz，但原先的 VCO0 无法覆盖这个频率。此时在右下角把 `VCO_MUX` 改成 **VCO1**。两款内部振荡器的范围见 [TI 数据手册首页](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=1)。\n\n若还要给其他器件供时钟，应逐路检查输出分频是否可实现。例如 3072 MHz 可用 4 分频得到 768 MHz，2457.6 MHz 可用 2 分频得到 1228.8 MHz。\n\n### 分清界面上的三个 N 相关字段\n\n| 字段 | 本例设置 | 在环路中的作用 |\n| --- | --- | --- |\n| `N Prescaler` | 4 | 先把 3072 MHz 预分频到 768 MHz |\n| `N Divider` | 20 | 再把 768 MHz 分频到 38.4 MHz，送回鉴相器 |\n| `N Cal Divider` | 本模式无需按目标倍频比调整 | 供级联零延迟模式进行 VCO 校准，普通双环的倍频计算不包含这一项 |\n\n设置 `Doubler = 2x`、`R Divider = 1`、`PLL2 NCLK MUX = PLL2_P`。从鉴相器的两侧分别计算一次，就能检查分频是否填对。\n\n```text\n参考端   19.2 MHz × 2 ÷ 1    = 38.4 MHz\n反馈端   3072 MHz ÷ 4 ÷ 20   = 38.4 MHz\n\n反推 VCO 频率\n19.2 MHz × 2 ÷ 1 × 4 × 20 = 3072 MHz\n```\n\n总倍频系数为 160，其中参考倍频器贡献了 2 倍，所以主 N 分频器只需填 **20**。关于校准分频器的适用条件，见 [TI 数据手册 §9.7.8.3](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=92)。\n\n最后确认 `PLL2_PD`、`VCO_PD`、`VCO_LDO_PD` 均未勾选，PLL2 电荷泵为 `Active`，内部 VCO 的极性选 `Negative`。普通双环采用上述两条内部反馈路径，可取消勾选 `FB_MUX_EN`。参考 [TI 普通双环配置表 5](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=50)。\n\n## 5. 在 Clock Outputs 页配置 307.2 MHz\n\nLMK04828B 将 14 路输出分为 7 组。以 CLKout2/3 为例，偶数端为 DCLKout2，奇数端为 SDCLKout3。两路都输出设备时钟时，共用本组分频器。\n\n\n\n![图片说明](assets/uploads/40458341608c580e0ff2decfd07ece572d9e2a2bd4a9e8eabd08c7e632574b38.png)\n\n\n\n| 字段 | 输出普通 307.2 MHz 设备时钟时的设置 |\n| --- | --- |\n| `CLKout2_3_PD` | 只要有一路要用，就取消勾选 |\n| `Divider` | 10，即 3072 MHz ÷ 10 = 307.2 MHz |\n| `DCLKout2_MUX` | `Divider only` |\n| `SDCLKout3_MUX` | 奇数端也要输出 307.2 MHz 时选 `Device Clock` |\n| `Half Step`、输出极性反转 | 不需要额外相移或反相时不勾选 |\n| 输出电平格式 | 分别按接收端输入标准、耦合及端接电路选择 |\n\n若奇数端用于 SYSREF，应在对应复用器选择 `SYSREF` 并单独配置同步参数。这里的 10 分频针对设备时钟。\n\n### 不用的端口如何关断\n\n`PD` 表示 Powerdown。勾选组级 `CLKout2_3_PD` 会关闭整个输出组，即使频率框仍显示 307.2 MHz，两路也都不会输出时钟。\n\n| 使用情况 | CLKout2_3_PD | DCLKout2 格式 | SDCLKout3 格式 | SDCLKout3_PD |\n| --- | --- | --- | --- | --- |\n| 两路均不用 | 勾选 | 可保留 | 可保留 | 可保留 |\n| 只用 DCLKout2 | 不勾选 | 所需电平 | Powerdown | 勾选 |\n| 只用 SDCLKout3 | 不勾选 | Powerdown | 所需电平 | 不勾选 |\n| 两路都用 | 不勾选 | 所需电平 | 所需电平 | 不勾选 |\n\n如果只用奇数端输出设备时钟，保留本组分频器，只关闭偶数端的输出驱动。整组都不用时，确认没有内部反馈依赖后再关断。相关寄存器见 [TI 数据手册 §9.7.2.6～7](https://www.ti.com/lit/ds/symlink/lmk04828.pdf#page=66)。\n\n## 6. 上板验证与排错\n\n1. **确认参考源。** 检查 CLKin1 上的 10 MHz 和 OSCin 上的 19.2 MHz，再核对 PS 实际驱动的 SEL1、SEL0 电平为 0、1。\n2. **写入配置。** 使用支持的编程接口时可执行 `Write All Registers`。若由 PS 通过 SPI 初始化，按器件规定的编程顺序写入，并确认触发了 VCO 校准。\n3. **分别检查锁定状态。** 若 STATUS_LD1、STATUS_LD2 已配置为相应 PLL 的数字锁定检测输出，可读取这两个信号。先确认状态脚的功能映射，再解释指示灯状态。\n4. **测量目标端口。** 在正确端接条件下检查实际输出频率、幅度和波形。307.2 MHz 对应的周期约为 **3.255 ns**。\n\n| 现象 | 优先检查 |\n| --- | --- |\n| 3072 MHz 标红 | `VCO_MUX` 是否仍选 VCO0 |\n| PLL1 显示 0.2 MHz 却不锁定 | PS 实际选源、参考输入、VCXO 控制电压及调谐方向 |\n| PLL2 显示 38.4 MHz 却不锁定 | OSCin 输入、VCO 选择、校准是否执行及环路参数 |\n| 页面显示 307.2 MHz，端口没有波形 | 组级 PD、单路输出格式、奇数端 PD 和输出复用器 |\n| 切换到 GNSS 后无法锁定 | CLKin2 是否有有效参考、OSCout 是否已关断、对应 R 分频是否正确 |\n\n调试时建议分别记录三项结果。TICS Pro 的频率框用于核对分频计算，锁定检测用于判断环路状态，端口实测用于确认接收端能否拿到所需时钟。"
      ]
    ]
  }
];
