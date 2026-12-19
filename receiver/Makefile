.PHONY: test stream exhaustive check-capture clean
test: stream exhaustive

stream: beacon_lock.v tb_stream.sv vectors.py spectrum.csv timing.py
	python3 vectors.py
	iverilog -g2012 -Wall -s tb_stream -o stream.vvp beacon_lock.v tb_stream.sv
	vvp stream.vvp
	python3 timing.py

exhaustive: beacon_lock.v tb_match.sv
	iverilog -g2012 -Wall -s tb_match -o match.vvp beacon_lock.v tb_match.sv
	vvp match.vvp

check-capture:
	node capture.js > generated.csv
	diff -u spectrum.csv generated.csv

clean:
	rm -f stimulus.txt trace.csv match.vvp stream.vvp generated.csv
