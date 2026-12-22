CC ?= cc
PYTHON ?= python3
CFLAGS ?= -std=c11 -O2 -Wall -Wextra -Werror -pedantic
export PYTHONDONTWRITEBYTECODE=1

.PHONY: all demo test clean sanitize
all: replay

taps.inc: chirp.py
	$(PYTHON) chirp.py > $@.tmp && mv $@.tmp $@

replay: replay.c ranger.c ranger.h taps.inc
	$(CC) $(CFLAGS) ranger.c replay.c -o $@

test_core: test_core.c ranger.c ranger.h taps.inc
	$(CC) $(CFLAGS) ranger.c test_core.c -o $@

demo: replay
	./replay < example.txt

test: replay test_core
	./test_core
	$(PYTHON) -m unittest -v test_replay

sanitize: taps.inc
	$(CC) $(CFLAGS) -fsanitize=address,undefined -fno-sanitize-recover=all -no-pie ranger.c test_core.c -o checked
	./checked

clean:
	rm -f replay test_core checked taps.inc taps.inc.tmp
