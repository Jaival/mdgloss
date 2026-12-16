# CPU scheduling

The scheduler decides which ready process runs next. A good policy keeps the CPU busy, finishes short jobs quickly and does not let any process wait forever.

## First come, first served

Processes run in the order they arrive. It is simple and fair in one sense, but a long job at the front makes every short job behind it wait. This is called the convoy effect.

## Shortest job first

The process with the shortest next CPU burst runs first. It gives the lowest average waiting time, but the scheduler can only estimate burst lengths, usually from an exponential average of the past bursts.

## Round robin

Each process gets a fixed time slice, the quantum, and then goes to the back of the queue. A small quantum makes the system feel responsive but spends more time on context switches. A large quantum turns round robin back into first come, first served.

## Priority scheduling

Each process has a priority and the highest one runs. Low-priority processes can starve. Ageing fixes this: the longer a process waits, the higher its priority becomes.
