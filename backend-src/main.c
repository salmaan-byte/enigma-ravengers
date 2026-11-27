#include "enigma.h"
#include <stdio.h>

static void show_menu(void) {
    puts("\n====================================================");
    puts("                 E N I G M A");
    puts("        ROTOR CIPHER & CLASSICAL CRYPTOGRAPHY");
    puts("====================================================");
    puts("  1. Enigma rotor machine (text)");
    puts("  2. Caesar / Vigenere cipher");
    puts("  3. Enigma rotor machine (text file)");
    puts("  4. About the project");
    puts("  0. Exit");
    puts("----------------------------------------------------");
}

int main(void) {
    int choice;
    for (;;) {
        show_menu();
        if (!read_int("Select an option: ", 0, 4, &choice)) {
            puts("Input ended. Exiting.");
            break;
        }
        switch (choice) {
            case 1: run_enigma_text(); break;
            case 2: run_classical_cipher(); break;
            case 3: run_file_cipher(); break;
            case 4: show_about(); break;
            case 0: puts("Thank you for using ENIGMA."); return 0;
        }
    }
    return 0;
}
