document.addEventListener('DOMContentLoaded', () => {

    const showPasswordCheckbox = document.getElementById('showPassword');
    const passwordInput = document.getElementById('senha');
    
    if(showPasswordCheckbox && passwordInput) {
        showPasswordCheckbox.addEventListener('change', function() {
            if(this.checked) {
                passwordInput.type = 'text';
            } else {
                passwordInput.type = 'senha';
            }
        });
    }

    const cadastroForm = document.getElementById('cadastroForm');
    
    if(cadastroForm) {
        cadastroForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('senha').value;
            const dob = document.getElementById('nascimento').value;
            const phone = document.getElementById('telefone').value;

            try {
                const response = await fetch('api/Registro.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, senha, nascimento, telefone })
                });

                const result = await response.json();

                if(result.status === 'success') {
                    alert('Cadastro realizado com sucesso!);
                    window.location.href = 'Index.html';
                } else {
                    alert(result.message);
                }
            } catch (error) {
                console.error("Erro no cadastro:", error);
                alert("Ocorreu um erro ao conectar com o servidor.");
            }
        });
    }
});
