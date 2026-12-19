// Rows contain reset, valid, symbol and the independent expected hit.
module tb_stream;
    logic clk = 0, reset, valid, symbol, expected;
    wire hit;
    integer fd, trace, rc, cycles = 0, hits = 0;
    beacon_lock dut(.clk(clk), .reset(reset), .valid(valid),
                    .symbol(symbol), .hit(hit));
    initial begin
        fd = $fopen("stimulus.txt", "r");
        trace = $fopen("trace.csv", "w");
        if (!fd || !trace) $fatal(1, "cannot open stimulus or trace");
        $fdisplay(trace, "cycle,reset,valid,symbol,hit");
        while (!$feof(fd)) begin
            rc = $fscanf(fd, "%b %b %b %b\n", reset, valid, symbol, expected);
            if (rc != 4) $fatal(1, "invalid stimulus at cycle %0d", cycles);
            #5 clk = 1;
            #1;
            if (hit !== expected)
                $fatal(1, "cycle %0d: expected %b, got %b", cycles, expected, hit);
            $fdisplay(trace, "%0d,%b,%b,%b,%b", cycles, reset, valid, symbol, hit);
            cycles = cycles + 1;
            hits = hits + hit;
            #4 clk = 0;
        end
        if (cycles < 50000 || hits < 24) $fatal(1, "incomplete test stream");
        $display("PASS: %0d cycles, %0d hit pulses", cycles, hits);
        $fclose(fd);
        $fclose(trace);
        $finish;
    end
endmodule
