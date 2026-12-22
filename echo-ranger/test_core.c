#include <assert.h>
#include <stdio.h>
#include "ranger.h"
#include "taps.inc"

static void test_delay(int d, int sign) {
    Ranger r = {0};
    for (int n = 0; n < FRAME; ++n) {
        int k = n - d;
        int x = (k >= 0 && k < WINDOW) ? sign * 10 * cosine[k] : 0;
        assert(!ranger_found(&r));
        ranger_push(&r, (int16_t)x);
    }
    assert(ranger_found(&r) && r.best == d && r.peak > 980);
    assert(ranger_push(&r, 123) == 0 && r.count == FRAME && r.best == d);
}

int main(void) {
    assert(range_mm(0, 1500) == 0);
    assert(range_mm(384, 1500) == 6000);
    assert(range_mm(384, 1480) == 5920);
    assert(range_mm(4, 1500) == 63); /* positive half rounds up */
    assert(range_mm(LAST, 1500) == 24000);
    for (int d = FIRST; d <= LAST; ++d)
        test_delay(d, d % 2 ? -1 : 1);

    Ranger clipped = {0}, reference = {0};
    for (int n = 0; n < FRAME; ++n) {
        bool pos = sine[n % WINDOW] >= 0;
        uint16_t a = ranger_push(&clipped, pos ? INT16_MAX : INT16_MIN);
        uint16_t b = ranger_push(&reference, pos ? 2047 : -2048);
        assert(a == b && a <= 1000);
    }
    printf("%d delay positions passed, state = %zu bytes on host\n",
           LAST - FIRST + 1, sizeof(Ranger));
    return 0;
}
