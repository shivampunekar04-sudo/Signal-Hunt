// Independent Hamming-distance oracle for every possible input window.
module tb_match;
    logic [19:0] candidate;
    wire match;
    integer n, hits, errors, bit_index;
    localparam logic [19:0] EXPECTED = 20'b10101110001010111000;
    beacon_match dut(.window(candidate), .match(match));
    initial begin
        hits = 0;
        for (n = 0; n < 1048576; n = n + 1) begin
            candidate = n[19:0];
            #1;
            errors = 0;
            for (bit_index = 0; bit_index < 20; bit_index = bit_index + 1)
                if (candidate[bit_index] != EXPECTED[bit_index]) errors = errors + 1;
            if (match !== (errors <= 1))
                $fatal(1, "mismatch %b, errors %d", candidate, errors);
            if (match) hits = hits + 1;
        end
        if (hits != 21) $fatal(1, "unexpected acceptance count");
        $display("PASS: 1048576 windows, %0d accepted", hits);
        $finish;
    end
endmodule
