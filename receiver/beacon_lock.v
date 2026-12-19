// Two consecutive 10-symbol frames with at most one incorrect bit in total.
// Symbols arrive MSB first. All inputs are synchronous to clk.
module beacon_match (
    input wire [19:0] window,
    output wire match
);
    localparam [9:0] KEY = 10'b1010111000;
    wire [19:0] diff = window ^ {KEY, KEY};
    // Subtracting one then ANDing clears the lowest set bit.
    assign match = (diff & (diff - 20'd1)) == 20'd0;
endmodule

module beacon_lock (
    input wire clk,
    input wire reset,
    input wire valid,
    input wire symbol,
    output reg hit
);
    reg [18:0] history;
    reg [4:0] used;
    wire match;
    beacon_match decoder(.window({history, symbol}), .match(match));

    always @(posedge clk) begin
        if (reset) begin
            history <= 0;
            used <= 0;
            hit <= 0;
        end else begin
            hit <= 0;
            if (valid) begin
                history <= {history[17:0], symbol};
                if (used < 19) used <= used + 1'b1;
                hit <= (used == 19) && match;
            end
        end
    end
endmodule
