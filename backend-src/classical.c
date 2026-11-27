#include "enigma.h"
#include <stdio.h>
#include <string.h>
#include <ctype.h>

static int ascii_letter(unsigned char c) {
    return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
}

void caesar_transform(const char *input, char *output, int shift) {
    size_t i;
    if (!input || !output) return;
    shift %= 26;
    if (shift < 0) shift += 26;
    for (i = 0; input[i]; ++i) {
        unsigned char c = (unsigned char)input[i];
        if (c >= 'A' && c <= 'Z') output[i] = (char)('A' + (c - 'A' + shift) % 26);
        else if (c >= 'a' && c <= 'z') output[i] = (char)('a' + (c - 'a' + shift) % 26);
        else output[i] = (char)c;
    }
    output[i] = '\0';
}

int vigenere_transform(const char *input, char *output, const char *key, int direction) {
    size_t i, k = 0, keylen;
    if (!input || !output || !key || (direction != 1 && direction != -1)) return 0;
    keylen = strlen(key);
    if (!keylen) return 0;
    for (i = 0; key[i]; ++i) if (!ascii_letter((unsigned char)key[i])) return 0;
    for (i = 0; input[i]; ++i) {
        unsigned char c = (unsigned char)input[i];
        if (ascii_letter(c)) {
            int shift = toupper((unsigned char)key[k % keylen]) - 'A';
            if (c >= 'A' && c <= 'Z') output[i] = (char)('A' + (c - 'A' + direction * shift + 26) % 26);
            else output[i] = (char)('a' + (c - 'a' + direction * shift + 26) % 26);
            ++k;
        } else output[i] = (char)c;
    }
    output[i] = '\0';
    return 1;
}

void run_classical_cipher(void) {
    char input[2048], output[2048], key[128];
    int method, operation;
    puts("\n--- CLASSICAL CIPHERS ---");
    if (!read_int("1. Caesar  2. Vigenere: ", 1, 2, &method)) return;
    if (!read_int("1. Encrypt  2. Decrypt: ", 1, 2, &operation)) return;
    if (!read_line("Enter message: ", input, sizeof input)) return;
    if (method == 1) {
        int shift;
        if (!read_int("Enter shift (0-25): ", 0, 25, &shift)) return;
        caesar_transform(input, output, operation == 1 ? shift : -shift);
    } else {
        size_t i;
        if (!read_line("Enter alphabetic keyword: ", key, sizeof key)) return;
        if (!vigenere_transform(input, output, key, operation == 1 ? 1 : -1)) {
            puts("Keyword must contain at least one letter (A-Z) only."); return;
        }
        for (i = 0; key[i]; ++i) key[i] = (char)toupper((unsigned char)key[i]);
    }
    printf("\nOutput: %s\n", output);
    puts("Educational ciphers are not secure for modern confidential data.");
    pause_enter();
}
