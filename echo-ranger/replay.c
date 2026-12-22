/* Read one capture as decimal ADC samples, optionally printing every score. */
#include "ranger.h"
#include <ctype.h>
#include <errno.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int fail(const char *reason) {
    fprintf(stderr, "%s\n", reason);
    return 2;
}

int main(int argc, char **argv) {
    bool trace = argc == 2 && !strcmp(argv[1], "--trace");
    if (argc != 1 && !trace) return fail("usage: ./replay [--trace]");
    Ranger r = {0};
    char line[80];
    if (trace) puts("delay,score");
    while (fgets(line, sizeof line, stdin)) {
        if (!strchr(line, '\n') && !feof(stdin)) return fail("overlong sample");
        if (r.count == FRAME) return fail("extra sample");
        char *end;
        errno = 0;
        long x = strtol(line, &end, 10);
        if (errno || end == line || x < -2048 || x > 2047)
            return fail("expected a signed 12-bit sample");
        while (isspace((unsigned char)*end)) ++end;
        if (*end) return fail("unexpected suffix");
        unsigned score = ranger_push(&r, (int16_t)x);
        if (trace && r.count >= FIRST + WINDOW)
            printf("%d,%u\n", r.count - WINDOW, score);
    }
    if (ferror(stdin) || r.count != FRAME) return fail("expected 1664 samples");
    if (!trace) {
        if (!ranger_found(&r)) puts("NO_ECHO");
        else printf("delay=%u range_mm=%" PRIu32 " score=%u\n",
                    (unsigned)r.best, range_mm(r.best, 1500), (unsigned)r.peak);
    }
    return 0;
}
