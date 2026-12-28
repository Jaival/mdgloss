# Virtual memory

Virtual memory gives each process its own address space, larger than the physical memory if needed. The hardware translates every virtual address to a physical one through the page table.

## Paging

Memory is split into fixed-size pages. A page table entry maps a virtual page to a physical frame and holds a valid bit, protection bits and a dirty bit. The translation lookaside buffer caches recent translations, because a walk through the page table on every access would be far too slow.

## Page faults

When a process touches a page that is not in memory, the hardware raises a page fault. The operating system finds a free frame, reads the page from disk, updates the page table and restarts the instruction.

## Replacement

When no frame is free, a page must be evicted. The optimal policy evicts the page used furthest in the future, which is impossible to know. Least recently used comes close, and the clock algorithm approximates it cheaply with one reference bit per frame.

## Thrashing

If the working sets of the running processes do not fit in memory, the system spends its time moving pages in and out instead of running them.
