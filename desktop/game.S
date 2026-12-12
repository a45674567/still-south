.section .rodata
.global game_begin
.global game_end
game_begin:
.incbin "game.html"
game_end:
.section .note.GNU-stack,"",@progbits
