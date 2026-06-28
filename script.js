let friends = {};
let expenses = [];
let isEditing = false;
let editIndex = null;

function addLog(message) {
    const logList = document.getElementById('log-list');
    const li = document.createElement('li');
    li.textContent = message;

    li.classList.add('log-entry');
    logList.insertBefore(li, logList.firstChild); // latest log on top
    requestAnimationFrame(() => li.classList.add('show'));
}

function refreshLogs() {
    const logList = document.getElementById('log-list');
    logList.innerHTML = '';
    expenses.forEach((expense) => {
        addLog(`${expense.payer} paid ₹${expense.amount} for ${expense.beneficiaries.join(', ')}`);
    });
}



function startExpense() {
    const eventName = document.getElementById('event-name').value;
    if(eventName.trim() === ""){
        alert("Please enter an event name.");
        return;
    }
    localStorage.setItem('eventName', eventName);
    window.location.href = 'expense.html';
}

document.addEventListener('DOMContentLoaded', function() {
    const eventTitle = document.getElementById('event-title');
    if(eventTitle) {
        eventTitle.textContent = `Split Event: ${localStorage.getItem('eventName') || "Expense Manager"}`;
        updateMemberDropdowns();
        document.getElementById('split-method').addEventListener('change', toggleCustomSplit);
    }
});

function addMember() {
    const newMember = document.getElementById('new-member').value.trim();
    if (newMember && !friends[newMember]) {
        friends[newMember] = { paid: 0, owed: 0 };
        updateMemberDropdowns();
        document.getElementById('new-member').value = "";
        addLog(`Added member: ${newMember}`, null, true);
    } else {
        alert("Enter a valid, unique member name.");
    }
}

function updateMemberDropdowns() {
    const payerDropdown = document.getElementById('payer');
    const beneficiariesList = document.getElementById('beneficiaries-list');

    payerDropdown.innerHTML = "";
    beneficiariesList.innerHTML = "";

    for (let name in friends) {
        let option1 = document.createElement('option');
        option1.value = name;
        option1.textContent = name;
        payerDropdown.appendChild(option1);

        let checkbox = document.createElement('label');
        checkbox.innerHTML = `<input type='checkbox' name='beneficiaries' value='${name}' onchange='updateCustomSplitInputs()'> ${name}`;
        beneficiariesList.appendChild(checkbox);
    }
    updateCustomSplitInputs();
}

function updateCustomSplitInputs() {
    const customSplitContainer = document.getElementById('custom-split-container');
    const selectedBeneficiaries = Array.from(document.querySelectorAll('input[name="beneficiaries"]:checked'));

    customSplitContainer.innerHTML = "";
    selectedBeneficiaries.forEach(checkbox => {
        let person = checkbox.value;
        let customInput = document.createElement('div');
        customInput.innerHTML = `${person}: <input type='number' id='split-${person}' placeholder='% or exact amount' min='0'>`;
        customSplitContainer.appendChild(customInput);
    });
}

function toggleCustomSplit() {
    const method = document.getElementById('split-method').value;
    const customSplitContainer = document.getElementById('custom-split-container');
    if(method === 'custom') {
        customSplitContainer.style.display = 'block';
    } else {
        customSplitContainer.style.display = 'none';
    }
}

function addExpense() {
    const payer = document.getElementById('payer').value;
    const amount = parseFloat(document.getElementById('amount-paid').value);
    const selectedCheckboxes = Array.from(document.querySelectorAll('input[name="beneficiaries"]:checked'));
    const beneficiaries = selectedCheckboxes.map(checkbox => checkbox.value);

    const splitMethod = document.getElementById('split-method').value;
    let customShares = {};
    let totalCustom = 0;

    if(splitMethod === 'custom') {
        beneficiaries.forEach(person => {
            const inputVal = parseFloat(document.getElementById(`split-${person}`).value);
            if(isNaN(inputVal) || inputVal <= 0) {
                alert(`Enter a valid split for ${person}`);
                return;
            }
            customShares[person] = inputVal;
            totalCustom += inputVal;
        });

        if(totalCustom !== 100 && totalCustom !== amount) {
            alert("Custom split values must total to 100% or the total amount.");
            return;
        }
    }

    if(payer && !isNaN(amount) && amount > 0 && beneficiaries.length > 0) {
        if(isEditing && editIndex !== null) {
            const oldExpense = expenses[editIndex];
            friends[oldExpense.payer].paid -= oldExpense.amount;
            oldExpense.beneficiaries.forEach(person => {
                let share = oldExpense.amount / oldExpense.beneficiaries.length;
                friends[person].owed -= share;
            });
            expenses[editIndex] = { payer, amount, beneficiaries };
            isEditing = false;
            editIndex = null;
        } else {
            expenses.push({ payer, amount, beneficiaries });
        }

        friends[payer].paid += amount;
        beneficiaries.forEach(person => {
            let share;
            if(splitMethod === 'custom') {
                if(totalCustom === 100) {
                    share = (amount * customShares[person]) / 100;
                } else {
                    share = customShares[person];
                }
            } else {
                share = amount / beneficiaries.length;
            }
            friends[person].owed += share;
        });

        addLog(`${payer} paid ₹${amount} for ${beneficiaries.join(', ')}`, expenses.length - 1);

        document.getElementById('amount-paid').value = "";
        selectedCheckboxes.forEach(cb => cb.checked = false);
        toggleCustomSplit();
    } else {
        alert("Please fill in all expense details correctly.");
    }
}

function calculateSplitAndShowBackground() {
    document.body.style.opacity = 0;
    setTimeout(() => {
        document.body.style.background = "url('BCKGRD3.webp') no-repeat center center fixed";
        document.body.style.backgroundSize = "cover";
        document.body.style.opacity = 1;
    }, 300);
    calculateSplit();
}

function calculateSplit() {
    const balanceList = document.getElementById('balance-list');
    balanceList.innerHTML = "";

    const resultList = document.getElementById('result-list');
    resultList.innerHTML = "";

    const creditors = [];
    const debtors = [];

    for (let name in friends) {
        const balance = friends[name].paid - friends[name].owed;
        const li = document.createElement('li');
        li.textContent = `${name}: ₹${balance.toFixed(2)}`;
        if (balance > 0) {
            li.classList.add('creditor');
            creditors.push({ name, balance });
        } else if (balance < 0) {
            li.classList.add('debtor');
            debtors.push({ name, balance: -balance });
        } else {
            li.classList.add('settlement');
        }
        balanceList.appendChild(li);
    }

    creditors.sort((a, b) => b.balance - a.balance);
    debtors.sort((a, b) => b.balance - a.balance);

    if (creditors.length === 0 && debtors.length === 0) {
        const li = document.createElement('li');
        li.textContent = "No settlements are to be made.";
        li.classList.add('settlement');
        resultList.appendChild(li);
        return;
    }

    while (creditors.length && debtors.length) {
        const creditor = creditors[0];
        const debtor = debtors[0];

        const settleAmount = Math.min(creditor.balance, debtor.balance);

        const li = document.createElement('li');
        li.textContent = `${debtor.name} owes ₹${settleAmount.toFixed(2)} to ${creditor.name}`;
        li.classList.add('settlement');
        resultList.appendChild(li);

        creditor.balance -= settleAmount;
        debtor.balance -= settleAmount;

        if (creditor.balance === 0) creditors.shift();
        if (debtor.balance === 0) debtors.shift();
    }
}
