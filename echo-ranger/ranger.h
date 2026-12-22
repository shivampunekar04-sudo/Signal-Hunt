#ifndef RANGER_H
#define RANGER_H
#include <stdint.h>
#include <stdbool.h>

/* One zero-initialized instance per ping. Feed signed samples from time zero.
 * Inspect result only after the full capture. No heap or floating point. */
enum { WINDOW = 128, FIRST = 144, LAST = 1536, FRAME = LAST + WINDOW,
       THRESHOLD = 500, LOOKAHEAD = 5, RMS_FLOOR = 50 };
typedef struct {
    int16_t ring[WINDOW];
    uint16_t count, best, peak, stop;
} Ranger;

/* Returns current similarity in parts per thousand. Zero while gated or idle.
 * The first crossing opens a short peak search. */
uint16_t ranger_push(Ranger *r, int16_t sample);
bool ranger_found(const Ranger *r);
uint32_t range_mm(uint16_t delay, uint16_t speed_mps);
#endif
