#include "enigma.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

int read_line(const char *prompt, char *buffer, size_t size) {
    size_t len;
    int ch;
    if (!buffer || size < 2) return 0;
    for (;;) {
        if (prompt) fputs(prompt, stdout);
        if (!fgets(buffer, (int)size, stdin)) return 0;
        len = strlen(buffer);
        if (len && buffer[len - 1] == '\n') {
            buffer[len - 1] = '\0';
            return 1;
        }
        ch = getchar();
        if (ch == EOF) return 1;
        if (ch == '\n') return 1;
        while (ch != '\n' && ch != EOF) ch = getchar();
        puts("Input is too long. Please try again.");
    }
}

int read_int(const char *prompt, int min, int max, int *value) {
    char line[128], *end;
    long parsed;
    if (!value || min > max) return 0;
    for (;;) {
        if (!read_line(prompt, line, sizeof line)) return 0;
        errno = 0;
        parsed = strtol(line, &end, 10);
        if (end == line) {
            printf("Please enter a whole number from %d to %d.\n", min, max);
            continue;
        }
        while (*end == ' ' || *end == '\t') ++end;
        if (*end == '\0' && errno == 0 && parsed >= min && parsed <= max) {
            *value = (int)parsed;
            return 1;
        }
        printf("Please enter a whole number from %d to %d.\n", min, max);
    }
}

void pause_enter(void) {
    char line[8];
    (void)read_line("\nPress ENTER to continue...", line, sizeof line);
}

void show_about(void) {
    puts("\nENIGMA - Educational Encryption & Decryption System");
    puts("Three-rotor Enigma-inspired machine with Reflector B.");
    puts("Also demonstrates Caesar and Vigenere classical ciphers.");
    puts("Use identical rotor order, ring settings and start positions to decrypt.");
    puts("\nIMPORTANT: Educational simulation only; not modern cryptographic security.");
    pause_enter();
}
