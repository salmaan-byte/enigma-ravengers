#include "enigma.h"
#include <stdio.h>
#include <string.h>
#include <ctype.h>

/* Historical Enigma I rotor wirings and Reflector B. */
static const char *ROTOR_WIRING[3] = {
    "EKMFLGDQVZNTOWYHXUSPAIBRCJ", /* I */
    "AJDKSIRUXBLHWTMCQGZNPYFVOE", /* II */
    "BDFHJLCPRTXVZNYEIWGAKMUSQO"  /* III */
};
static const char ROTOR_NOTCH[3] = {'Q', 'E', 'V'};
static const char REFLECTOR_B[] = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

static int mod26(int n) { n %= 26; return n < 0 ? n + 26 : n; }
static int letter_value(char c) { return toupper((unsigned char)c) - 'A'; }
static int is_ascii_letter(unsigned char c) {
    return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
}

static int forward_wheel(int input, int rotor, int ring, int pos) {
    int shifted = mod26(input + pos - ring);
    int wired = ROTOR_WIRING[rotor][shifted] - 'A';
    return mod26(wired - pos + ring);
}

static int reverse_wheel(int input, int rotor, int ring, int pos) {
    int shifted = mod26(input + pos - ring);
    int wired;
    for (wired = 0; wired < 26; ++wired)
        if (ROTOR_WIRING[rotor][wired] - 'A' == shifted) break;
    return mod26(wired - pos + ring);
}

static void step_rotors(EnigmaSettings *m) {
    int middle_at_notch = m->position[1] == letter_value(ROTOR_NOTCH[m->rotor[1]]);
    int right_at_notch = m->position[2] == letter_value(ROTOR_NOTCH[m->rotor[2]]);
    /* Enigma's double-step: middle at notch advances both left and middle. */
    if (middle_at_notch) m->position[0] = mod26(m->position[0] + 1);
    if (middle_at_notch || right_at_notch) m->position[1] = mod26(m->position[1] + 1);
    m->position[2] = mod26(m->position[2] + 1);
}

static char encipher_letter(EnigmaSettings *m, char input) {
    int x = letter_value(input);
    step_rotors(m);
    x = forward_wheel(x, m->rotor[2], m->ring[2], m->position[2]);
    x = forward_wheel(x, m->rotor[1], m->ring[1], m->position[1]);
    x = forward_wheel(x, m->rotor[0], m->ring[0], m->position[0]);
    x = REFLECTOR_B[x] - 'A';
    x = reverse_wheel(x, m->rotor[0], m->ring[0], m->position[0]);
    x = reverse_wheel(x, m->rotor[1], m->ring[1], m->position[1]);
    x = reverse_wheel(x, m->rotor[2], m->ring[2], m->position[2]);
    return (char)('A' + x);
}

int enigma_transform(const char *input, char *output, size_t output_size,
                     const EnigmaSettings *settings) {
    size_t i, j = 0;
    EnigmaSettings machine;
    int a, b, c;
    if (!input || !output || !settings || output_size == 0) return 0;
    for (i = 0; i < 3; ++i) {
        if (settings->rotor[i] < 0 || settings->rotor[i] > 2 ||
            settings->ring[i] < 0 || settings->ring[i] > 25 ||
            settings->position[i] < 0 || settings->position[i] > 25) return 0;
    }
    a = settings->rotor[0]; b = settings->rotor[1]; c = settings->rotor[2];
    if (a == b || a == c || b == c) return 0;
    machine = *settings;
    for (i = 0; input[i]; ++i) {
        unsigned char ch = (unsigned char)input[i];
        if (j + 1 >= output_size) { output[0] = '\0'; return 0; }
        if (is_ascii_letter(ch)) {
            char encoded = encipher_letter(&machine, (char)ch);
            output[j++] = (ch >= 'a' && ch <= 'z') ?
                (char)tolower((unsigned char)encoded) : encoded;
        } else output[j++] = (char)ch;
    }
    output[j] = '\0';
    return 1;
}

static int get_setting(const char *label, int *out) {
    char s[64];
    if (!read_line(label, s, sizeof s)) return 0;
    if (strlen(s) != 1 || !((s[0] >= 'A' && s[0] <= 'Z') ||
                            (s[0] >= 'a' && s[0] <= 'z'))) {
        puts("Enter exactly one letter A-Z."); return -1;
    }
    *out = letter_value(s[0]);
    return 1;
}

static int configure_machine(EnigmaSettings *m) {
    int r;
    puts("\nChoose rotor order from left to right:");
    puts("  1 = I, 2 = II, 3 = III (use each exactly once)");
    for (;;) {
        int left, middle, right;
        if (!read_int("Left rotor (1-3): ", 1, 3, &left)) return 0;
        if (!read_int("Middle rotor (1-3): ", 1, 3, &middle)) return 0;
        if (!read_int("Right rotor (1-3): ", 1, 3, &right)) return 0;
        if (left != middle && left != right && middle != right) {
            m->rotor[0] = left - 1; m->rotor[1] = middle - 1; m->rotor[2] = right - 1;
            break;
        }
        puts("Each rotor must be different. Choose again.");
    }
    for (r = 0; r < 3; ++r) {
        int result; char prompt[80];
        (void)snprintf(prompt, sizeof prompt, "Ring setting for rotor %c (A-Z): ", "LMR"[r]);
        do { result = get_setting(prompt, &m->ring[r]); } while (result == -1);
        if (!result) return 0;
    }
    for (r = 0; r < 3; ++r) {
        int result; char prompt[80];
        (void)snprintf(prompt, sizeof prompt, "Starting position for rotor %c (A-Z): ", "LMR"[r]);
        do { result = get_setting(prompt, &m->position[r]); } while (result == -1);
        if (!result) return 0;
    }
    return 1;
}

void run_enigma_text(void) {
    char input[2048], output[2048];
    EnigmaSettings machine;
    puts("\n--- ENIGMA ROTOR MACHINE ---");
    puts("Encryption and decryption use the same operation and settings.");
    if (!configure_machine(&machine)) return;
    if (!read_line("Enter message (max 2047 characters): ", input, sizeof input)) return;
    if (!enigma_transform(input, output, sizeof output, &machine)) {
        puts("Message is too long or machine settings are invalid."); return;
    }
    printf("\nOutput: %s\n", output);
    puts("Note: non-ASCII letters, punctuation and spaces are preserved and do not advance rotors.");
    pause_enter();
}

void run_file_cipher(void) {
    char in_path[MAX_PATH_LEN], out_path[MAX_PATH_LEN];
    FILE *in = NULL, *out = NULL;
    EnigmaSettings machine;
    int ch, failed = 0;
    puts("\n--- ENIGMA FILE TRANSFORM ---");
    puts("Reads a text file and writes transformed text to a NEW file.");
    puts("Existing output files are never overwritten.");
    if (!configure_machine(&machine)) return;
    if (!read_line("Input file path: ", in_path, sizeof in_path)) return;
    if (!read_line("New output file path: ", out_path, sizeof out_path)) return;
    if (strcmp(in_path, out_path) == 0) { puts("Input and output paths must differ."); return; }
    in = fopen(in_path, "rb");
    if (!in) { perror("Could not open input file"); return; }
    /* C11 exclusive-create mode prevents accidental overwrite and alias truncation. */
    out = fopen(out_path, "wbx");
    if (!out) {
        perror("Could not create output (it may already exist)");
        fclose(in); return;
    }
    while ((ch = fgetc(in)) != EOF) {
        unsigned char byte = (unsigned char)ch;
        int written;
        if (is_ascii_letter(byte)) {
            char transformed = encipher_letter(&machine, (char)byte);
            if (byte >= 'a' && byte <= 'z') transformed = (char)tolower((unsigned char)transformed);
            written = fputc((unsigned char)transformed, out);
        } else written = fputc(ch, out);
        if (written == EOF) { failed = 1; break; }
    }
    if (ferror(in) || ferror(out)) failed = 1;
    if (fclose(in) != 0) failed = 1;
    if (fclose(out) != 0) failed = 1;
    if (failed) {
        (void)remove(out_path);
        puts("File transformation failed. Incomplete output was removed where possible.");
    } else printf("File transformed successfully: %s\n", out_path);
    pause_enter();
}
