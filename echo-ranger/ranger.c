#include "ranger.h"
#include "taps.inc"

_Static_assert(PING_LEN == WINDOW && WINDOW == 128, "check tap length and bounds");
_Static_assert((WINDOW & (WINDOW - 1)) == 0, "ring requires a power of two");

/* With 12-bit samples each dot product is bounded by 128*2048*127.
 * Both squares together, scaled by 1000, fit in a signed 64-bit integer. */
static uint16_t similarity(const Ranger *r) {
    int32_t i = 0, q = 0;
    uint32_t energy = 0;
    for (unsigned k = 0; k < WINDOW; ++k) {
        int32_t x = r->ring[(r->count + k) & (WINDOW - 1)];
        i += x * cosine[k];
        q += x * sine[k];
        energy += (uint32_t)(x*x);
    }
    if (energy < (uint32_t)WINDOW * RMS_FLOOR * RMS_FLOOR) return 0;
    uint64_t power = (uint64_t)((int64_t)i*i + (int64_t)q*q);
    uint64_t scale = energy * REF_ENERGY;
    uint64_t score = (1000 * power + scale / 2) / scale;
    return score > 1000 ? 1000 : (uint16_t)score;
}

uint16_t ranger_push(Ranger *r, int16_t sample) {
    if (r->count >= FRAME) return 0;
    if (sample < -2048) sample = -2048;
    if (sample > 2047) sample = 2047;
    r->ring[r->count & (WINDOW - 1)] = sample;
    ++r->count;
    if (r->count < FIRST + WINDOW) return 0;
    uint16_t delay = r->count - WINDOW;
    uint16_t score = similarity(r);
    if (!r->stop && score >= THRESHOLD) r->stop = delay + LOOKAHEAD;
    if (delay <= r->stop && score > r->peak) {
        r->peak = score;
        r->best = delay;
    }
    return score;
}

bool ranger_found(const Ranger *r) {
    return r->count == FRAME && r->peak >= THRESHOLD;
}

uint32_t range_mm(uint16_t delay, uint16_t speed_mps) {
    uint64_t numerator = (uint64_t)delay * speed_mps * 1000;
    return (uint32_t)((numerator + SAMPLE_HZ) / (2 * SAMPLE_HZ));
}
